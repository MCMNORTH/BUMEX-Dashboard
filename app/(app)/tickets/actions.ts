"use server";

import { redirect } from "next/navigation";

import { requireRouteAccess } from "@/lib/auth/server";
import { isManagerLikeRole } from "@/lib/auth/permissions";
import { getProjectById } from "@/lib/projects/service";
import { getCurrentLocale } from "@/lib/i18n/server";
import {
  getTicketById,
  createTicket,
  deleteTicket,
  moveTicketToStage,
  normalizeMoveReason,
  updateTicket,
  type TicketStageChange,
} from "@/lib/tickets/service";
import {
  ARCHIVED_STAGE_VALUE,
  describeTransitionError,
  estimateHours,
  evaluateTransition,
  findStage,
  getActiveStages,
  getCompletionRule,
  getDefaultStage,
  missingEstimate,
  stageStatus,
} from "@/lib/tickets/workflow";
import { getBoardWorkflow } from "@/lib/tickets/workflow-service";
import {
  createSubtasks,
  deleteSubtask,
  getSubtaskById,
  getSubtaskOwnerCandidate,
  renameSubtask,
  reorderSubtasks,
  setSubtaskDone,
  setSubtaskDueDate,
  setSubtaskOwner,
  SUBTASK_BATCH_LIMIT,
  SUBTASK_TITLE_MAX_LENGTH,
} from "@/lib/tickets/subtasks";
import type {
  TicketFormValues,
  TicketPriority,
  TicketRecord,
  TicketStatus,
  TicketType,
} from "@/types/ticket";

export type TicketActionState = {
  error?: string;
  success?: boolean;
  /** Set when the form asked to stay open for the next ticket instead of leaving. */
  created?: { id: string; title: string };
};

export type TicketMoveActionState = {
  error?: string;
  success?: boolean;
  /** Why the board refused the move; "reason_required" means it may be retried with a reason. */
  code?: string;
  stageId?: string;
};

type Locale = "en" | "fr";

/** A refusal in the person's language: Vanguard's FR/EN switch sets the cookie getCurrentLocale() reads. */
const tr = (locale: Locale, fr: string, en: string) => (locale === "fr" ? fr : en);
const notFound = (locale: Locale) => tr(locale, "Ticket introuvable.", "The ticket could not be found.");

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseTicketFormData(formData: FormData): TicketFormValues {
  return {
    title: getString(formData, "title"),
    description: getString(formData, "description"),
    project_id: getString(formData, "project_id"),
    assignee_id: getString(formData, "assignee_id"),
    reporter_id: getString(formData, "reporter_id"),
    // Derived from the stage before saving.
    status: "todo",
    // Older forms posted a status; on built-in boards the status is the stage id.
    stage_id: getString(formData, "stage_id") || getString(formData, "status"),
    stage_reason: getString(formData, "stage_reason"),
    priority: getString(formData, "priority") as TicketPriority,
    type: getString(formData, "type") as TicketType,
    due_date: getString(formData, "due_date"),
    estimated_hours: getString(formData, "estimated_hours"),
    actual_hours: getString(formData, "actual_hours"),
    github_issue_url: getString(formData, "github_issue_url"),
    labels: formData.has("labels") ? getString(formData, "labels") : undefined,
  };
}

function validate(values: TicketFormValues, locale: Locale) {
  if (!values.title || !values.project_id || !values.priority || !values.type) {
    return tr(locale, "Le titre, la mission, la priorité et le type sont obligatoires.", "Title, project, priority, and type are required.");
  }

  if (values.estimated_hours && (Number.isNaN(Number(values.estimated_hours)) || Number(values.estimated_hours) < 0)) {
    return tr(locale, "L’estimation doit être un nombre d’heures positif.", "Estimated hours must be a valid positive number.");
  }

  if (values.actual_hours && (Number.isNaN(Number(values.actual_hours)) || Number(values.actual_hours) < 0)) {
    return tr(locale, "Le temps passé doit être un nombre d’heures positif.", "Actual hours must be a valid positive number.");
  }

  if (values.github_issue_url) {
    const refused = tr(locale, "Le lien GitHub doit être une adresse web valide.", "GitHub issue URL must be a valid web address.");
    try {
      const url = new URL(values.github_issue_url);

      if (!["http:", "https:"].includes(url.protocol)) {
        return refused;
      }
    } catch {
      return refused;
    }
  }

  return null;
}

async function canManageProjectScope(projectId: string, userId: string) {
  const project = await getProjectById(projectId);

  if (!project) {
    return false;
  }

  return (
    project.owner_id === userId
    || project.members.some((member) => member.user?.id === userId)
  );
}

async function assertCanMutateTicket(
  ticket: TicketRecord,
  userId: string,
  role: "admin" | "manager" | "supervisor" | "employee" | "shareholder",
  locale: Locale,
  nextValues?: TicketFormValues,
) {
  if (role === "shareholder") {
    return tr(locale, "Les actionnaires consultent les tickets sans pouvoir les modifier.", "Shareholders have read-only ticket access.");
  }

  if (isManagerLikeRole(role)) {
    const canManage = await canManageProjectScope(ticket.project_id, userId);

    if (!canManage) {
      return tr(locale, "Vous ne pouvez modifier que les tickets des missions que vous gérez.", "Entity-level leads can only update tickets in projects they manage.");
    }
  }

  if (role === "employee") {
    if (!canEmployeeMutateTicket(ticket, userId)) {
      return tr(locale, "Vous ne pouvez modifier que les tickets qui vous sont assignés.", "Employees can only update tickets assigned to them.");
    }

    if (nextValues && !isEmployeePayloadSafe(nextValues, ticket, userId)) {
      return tr(locale, "Vous ne pouvez ni réassigner un ticket ni le changer de mission.", "Employees cannot reassign or move tickets.");
    }
  }

  return null;
}

function canEmployeeMutateTicket(ticket: TicketRecord, userId: string) {
  return ticket.assignee_id === userId;
}

function isEmployeePayloadSafe(values: TicketFormValues, ticket: TicketRecord, userId: string) {
  return (
    values.project_id === ticket.project_id
    && values.assignee_id === userId
    && values.reporter_id === (ticket.reporter_id ?? "")
  );
}

export async function createTicketAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();

  if (auth.role !== "admin" && !isManagerLikeRole(auth.role)) {
    return { error: tr(locale, "Vous n’avez pas le droit de créer des tickets.", "You do not have permission to create tickets.") };
  }

  const values = parseTicketFormData(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  const subtaskTitles = parseSubtaskTitles(formData, locale);

  if ("error" in subtaskTitles) {
    return { error: subtaskTitles.error };
  }

  if (isManagerLikeRole(auth.role)) {
    const canManage = await canManageProjectScope(values.project_id, auth.profile.id);

    if (!canManage) {
      return { error: tr(locale, "Vous ne pouvez créer des tickets que dans les missions que vous gérez.", "Entity-level leads can only create tickets in projects they manage.") };
    }
  }

  // New tickets start in the board's default stage, or in an active stage of it the creator picked (not a completed
  // one: completing is the reporter's sign-off).
  const workflow = await getBoardWorkflow(values.project_id);
  const picked = getActiveStages(workflow).find((stage) => stage.id === values.stage_id && !stage.is_completed);
  const startStage = picked ?? getDefaultStage(workflow);
  if (missingEstimate(startStage, values.estimated_hours)) {
    return { error: describeTransitionError({ code: "estimate_required", from: startStage.name, to: startStage.name }, locale) };
  }
  values.stage_id = startStage.id;
  values.status = stageStatus(startStage);

  // The assignee is emailed unless the creator unticked it; absent means yes.
  const ticketId = await createTicket(values, auth.profile.id, {
    emailAssignee: getString(formData, "notify_assignee_email") !== "0",
  });
  await createSubtasks(ticketId, subtaskTitles.titles, auth.profile.id);

  if (getString(formData, "create_another") === "1") {
    return { created: { id: ticketId, title: values.title } };
  }

  redirect("/tickets?toast=ticket-created");
}

export async function updateTicketAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const result = await saveTicketEdit(formData);
  if (result.error) {
    return result;
  }
  redirect(`/tickets/${getString(formData, "ticket_id")}?toast=ticket-updated`);
}

/** The edit form's save, staying where it was sent from (BUMEX Vanguard's ticket, vanguard/one/Ticket.tsx). */
export async function editTicketAction(formData: FormData): Promise<TicketActionState> {
  return saveTicketEdit(formData);
}

async function saveTicketEdit(formData: FormData): Promise<TicketActionState> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();
  const ticketId = getString(formData, "ticket_id");

  if (!ticketId) {
    return { error: tr(locale, "Identifiant du ticket manquant.", "Missing ticket identifier.") };
  }

  const currentTicket = await getTicketById(ticketId, auth.role);

  if (!currentTicket) {
    return { error: notFound(locale) };
  }

  const values = parseTicketFormData(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  const permissionError = await assertCanMutateTicket(
    currentTicket,
    auth.profile.id,
    auth.role,
    locale,
    values,
  );

  if (permissionError) {
    return { error: permissionError };
  }

  const stage = await applyFormStage(currentTicket, values, locale, auth.profile.id);

  if ("error" in stage) {
    return { error: stage.error };
  }

  await updateTicket(ticketId, values, auth.profile.id, stage.change);
  return { success: true };
}

const EDITABLE_FIELDS = ["title", "description", "stage_id", "project_id", "assignee_id", "reporter_id", "priority", "type", "due_date", "estimated_hours", "labels", "github_issue_url"] as const;
export type TicketField = (typeof EDITABLE_FIELDS)[number];

/**
 * One field of a ticket changed in place (BUMEX Vanguard's ticket page, vanguard/one/Ticket.tsx): the ticket as it is,
 * that field changed, through the edit's checks, history and notifications.
 */
export async function updateTicketFieldAction(ticketId: string, field: TicketField, value: string | string[] | null): Promise<TicketActionState> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();
  if (!EDITABLE_FIELDS.includes(field)) {
    return { error: tr(locale, "Ce champ ne se modifie pas ici.", "This field cannot be changed here.") };
  }
  const current = await getTicketById(String(ticketId), auth.role);
  if (!current) {
    return { error: notFound(locale) };
  }
  const values: Record<string, string> = {
    ticket_id: current.id,
    title: current.title,
    description: current.description ?? "",
    project_id: current.project_id,
    assignee_id: current.assignee_id ?? "",
    reporter_id: current.reporter_id ?? "",
    stage_id: current.status === "archived" ? ARCHIVED_STAGE_VALUE : current.stage_id,
    priority: current.priority,
    type: current.type,
    due_date: current.due_date?.slice(0, 10) ?? "",
    estimated_hours: current.estimated_hours?.toString() ?? "",
    actual_hours: current.actual_hours?.toString() ?? "",
    github_issue_url: current.github_issue_url ?? "",
    labels: JSON.stringify(current.labels ?? []),
  };
  values[field] = Array.isArray(value) ? JSON.stringify(value) : (value ?? "");
  // another mission's board: its default stage (the server picks it)
  if (field === "project_id" && values.project_id !== current.project_id) {
    values.stage_id = "";
  }
  const form = new FormData();
  for (const [key, entry] of Object.entries(values)) form.set(key, entry);
  return saveTicketEdit(form);
}

/** Deleting a ticket from BUMEX Vanguard: the same rules as deleteTicketAction, an answer instead of a redirect. */
export async function removeTicketAction(ticketId: string): Promise<TicketActionState> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();
  const refused = { error: locale === "fr" ? "Vous ne pouvez pas supprimer ce ticket." : "You cannot delete this ticket." };
  if (auth.role !== "admin" && !isManagerLikeRole(auth.role)) {
    return refused;
  }
  const ticket = await getTicketById(String(ticketId), auth.role);
  if (!ticket || (isManagerLikeRole(auth.role) && !(await canManageProjectScope(ticket.project_id, auth.profile.id)))) {
    return refused;
  }
  await deleteTicket(ticket.id);
  return { success: true };
}

export async function deleteTicketAction(formData: FormData) {
  const auth = await requireRouteAccess("tickets");
  const ticketId = getString(formData, "ticket_id");

  if (!ticketId) {
    redirect("/tickets?toast=ticket-delete-error");
  }

  if (auth.role !== "admin" && !isManagerLikeRole(auth.role)) {
    redirect(`/tickets/${ticketId}?toast=ticket-delete-error`);
  }

  const ticket = await getTicketById(ticketId, auth.role);

  if (!ticket) {
    redirect("/tickets?toast=ticket-delete-error");
  }

  if (isManagerLikeRole(auth.role)) {
    const canManage = await canManageProjectScope(ticket.project_id, auth.profile.id);

    if (!canManage) {
      redirect(`/tickets/${ticketId}?toast=ticket-delete-error`);
    }
  }

  await deleteTicket(ticketId);
  redirect("/tickets?toast=ticket-deleted");
}

/**
 * Applies the stage picked in the edit form to `values`, under the same board rules as
 * drag and drop. Moving a ticket to another project puts it on that board's stage
 * directly: that is not a move on either board, but it still takes the reporter to
 * complete the ticket. The reporter is the one saved before this edit.
 */
async function applyFormStage(
  ticket: TicketRecord,
  values: TicketFormValues,
  locale: "en" | "fr",
  actorUserId: string,
): Promise<{ error: string } | { change?: TicketStageChange }> {
  const sameBoard = values.project_id === ticket.project_id;
  const workflow = await getBoardWorkflow(values.project_id);
  // a stage may force an estimate (2026-11-02): the one this edit saves
  const rules = { ...getCompletionRule(ticket, actorUserId), hasEstimate: estimateHours(values.estimated_hours) !== null };
  const requested = values.stage_id || (sameBoard ? ticket.stage_id : getDefaultStage(workflow).id);

  if (requested === ARCHIVED_STAGE_VALUE) {
    values.status = "archived";
    values.stage_id = sameBoard ? ticket.stage_id : getDefaultStage(workflow).id;
    return {};
  }

  const stage = findStage(workflow, requested);

  if (!sameBoard) {
    if (!stage || stage.archived_at) {
      return {
        error: locale === "fr"
          ? "Choisissez une étape active du tableau du nouveau projet."
          : "Choose an active stage of the new project's board.",
      };
    }

    if (stage.is_completed && ticket.status !== "done" && !rules.canComplete) {
      return {
        error: describeTransitionError(
          { code: "reporter_only", from: ticket.stage_name ?? ticket.stage_id, to: stage.name, noReporter: !rules.hasReporter },
          locale,
        ),
      };
    }

    if (missingEstimate(stage, values.estimated_hours)) {
      return { error: describeTransitionError({ code: "estimate_required", from: ticket.stage_name ?? ticket.stage_id, to: stage.name }, locale) };
    }

    values.stage_id = stage.id;
    values.status = stageStatus(stage);
    return {};
  }

  const reason = normalizeMoveReason(values.stage_reason);
  const check = evaluateTransition(workflow, ticket.stage_id, requested, reason, rules);

  if (!check.ok) {
    return { error: describeTransitionError(check.error, locale) };
  }

  // Restoring an archived ticket into a stage that was archived since would hide it.
  if (stage!.archived_at) {
    return { error: describeTransitionError({ code: "archived_stage", from: stage!.name, to: stage!.name }, locale) };
  }

  values.stage_id = stage!.id;
  values.status = stageStatus(stage!);

  if (check.noop) {
    // a ticket in a stage that forces an estimate keeps one (one set before the stage forced it may stay unestimated)
    if (estimateHours(ticket.estimated_hours) !== null && missingEstimate(stage, values.estimated_hours)) {
      return { error: describeTransitionError({ code: "estimate_required", from: stage!.name, to: stage!.name }, locale) };
    }
    return {};
  }

  return {
    change: {
      fromStageId: ticket.stage_id,
      toStageId: stage!.id,
      fromName: findStage(workflow, ticket.stage_id)?.name ?? ticket.stage_id,
      toName: stage!.name,
      reason: reason || null,
    },
  };
}

/**
 * Board drag and drop. `stageId` targets a stage of the ticket's board; `status` targets
 * a column of a board mixing several projects. The server reads the ticket's current
 * stage itself and applies the board's rules, whatever the browser decided.
 */
export async function moveTicketStageAction(
  ticketId: string,
  target: { stageId?: string; status?: TicketStatus },
  reason?: string,
  // the estimate asked when the stage forces one and the ticket has none (2026-11-02)
  estimate?: number,
): Promise<TicketMoveActionState> {
  const auth = await requireRouteAccess("tickets");
  const locale = await getCurrentLocale();
  const ticket = await getTicketById(String(ticketId), auth.role);

  if (!ticket) {
    return { error: notFound(locale) };
  }

  // The reporter signs work off, so they may move their ticket without other edit rights on it.
  const isReporter = auth.role !== "shareholder" && ticket.reporter_id === auth.profile.id;
  const permissionError = isReporter ? null : await assertCanMutateTicket(ticket, auth.profile.id, auth.role, locale);

  if (permissionError) {
    return { error: permissionError };
  }

  const moveTarget = target?.stageId
    ? { stageId: String(target.stageId) }
    : target?.status
      ? { status: String(target.status) as TicketStatus }
      : null;

  if (!moveTarget) {
    return { error: locale === "fr" ? "Étape de destination manquante." : "Missing destination stage." };
  }

  const result = await moveTicketToStage(ticket, moveTarget, {
    reason: typeof reason === "string" ? reason : "",
    estimateHours: estimateHours(estimate),
    actorUserId: auth.profile.id,
    locale,
  });

  if (!result.ok) {
    return { error: result.message, code: result.code, stageId: result.stageId };
  }

  return { success: true };
}

// ---- sub-tasks ----------------------------------------------------------------
// Anyone who may update a ticket may manage its sub-tasks. Choosing assignees is
// limited to admins and managers, like ticket assignment, and a sub-task's
// assignee may tick it off even when they cannot edit the rest of the ticket.

export type SubtaskActionState = {
  error?: string;
  success?: boolean;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function validateSubtaskTitle(title: string, locale: Locale) {
  if (!title) {
    return tr(locale, "Une sous-tâche a besoin d’un titre.", "A sub-task needs a title.");
  }

  if (title.length > SUBTASK_TITLE_MAX_LENGTH) {
    return tr(locale, `Le titre d’une sous-tâche est limité à ${SUBTASK_TITLE_MAX_LENGTH} caractères.`, `Sub-task titles are limited to ${SUBTASK_TITLE_MAX_LENGTH} characters.`);
  }

  return null;
}

/** Sub-task titles typed into the create-ticket form (repeated `subtasks` fields). */
function parseSubtaskTitles(formData: FormData, locale: Locale) {
  const titles = formData
    .getAll("subtasks")
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);

  if (titles.length > SUBTASK_BATCH_LIMIT) {
    return { error: tr(locale, `Un ticket commence avec ${SUBTASK_BATCH_LIMIT} sous-tâches au plus.`, `A ticket can start with at most ${SUBTASK_BATCH_LIMIT} sub-tasks.`) } as const;
  }

  const invalid = titles.map((title) => validateSubtaskTitle(title, locale)).find(Boolean);

  return invalid ? { error: invalid } as const : { titles } as const;
}

async function loadMutableTicket(ticketId: string, locale: Locale) {
  const auth = await requireRouteAccess("tickets");
  const ticket = await getTicketById(ticketId, auth.role);

  if (!ticket) {
    return { error: notFound(locale) } as const;
  }

  const permissionError = await assertCanMutateTicket(ticket, auth.profile.id, auth.role, locale);

  if (permissionError) {
    return { error: permissionError } as const;
  }

  return { auth, ticket } as const;
}

/** Loads a sub-task with its ticket; `permissionError` is set when the caller cannot edit the ticket. */
async function loadSubtask(subtaskId: string, locale: Locale) {
  const auth = await requireRouteAccess("tickets");
  const subtask = await getSubtaskById(subtaskId);

  if (!subtask) {
    return { error: tr(locale, "Sous-tâche introuvable.", "The sub-task could not be found.") } as const;
  }

  const ticket = await getTicketById(subtask.task_id, auth.role);

  if (!ticket) {
    return { error: notFound(locale) } as const;
  }

  const permissionError = await assertCanMutateTicket(ticket, auth.profile.id, auth.role, locale);

  return { auth, ticket, subtask, permissionError } as const;
}

export async function createSubtaskAction(ticketId: string, rawTitle: string): Promise<SubtaskActionState> {
  const locale = await getCurrentLocale();
  const title = rawTitle.trim();
  const validationError = validateSubtaskTitle(title, locale);

  if (validationError) {
    return { error: validationError };
  }

  const scope = await loadMutableTicket(ticketId, locale);

  if ("error" in scope) {
    return { error: scope.error };
  }

  await createSubtasks(scope.ticket.id, [title], scope.auth.profile.id);

  return { success: true };
}

export async function toggleSubtaskAction(subtaskId: string, isDone: boolean): Promise<SubtaskActionState> {
  const scope = await loadSubtask(subtaskId, await getCurrentLocale());

  if ("error" in scope) {
    return { error: scope.error };
  }

  if (scope.permissionError && scope.subtask.assignee_id !== scope.auth.profile.id) {
    return { error: scope.permissionError };
  }

  if (scope.subtask.is_done !== isDone) {
    await setSubtaskDone(scope.subtask, isDone, scope.auth.profile.id);
  }

  return { success: true };
}

export async function renameSubtaskAction(subtaskId: string, rawTitle: string): Promise<SubtaskActionState> {
  const locale = await getCurrentLocale();
  const title = rawTitle.trim();
  const validationError = validateSubtaskTitle(title, locale);

  if (validationError) {
    return { error: validationError };
  }

  const scope = await loadSubtask(subtaskId, locale);

  if ("error" in scope || scope.permissionError) {
    return { error: scope.error ?? scope.permissionError ?? undefined };
  }

  if (scope.subtask.title !== title) {
    await renameSubtask(scope.subtask, title);
  }

  return { success: true };
}

export async function setSubtaskOwnerAction(subtaskId: string, assigneeId: string | null): Promise<SubtaskActionState> {
  const locale = await getCurrentLocale();
  const scope = await loadSubtask(subtaskId, locale);

  if ("error" in scope || scope.permissionError) {
    return { error: scope.error ?? scope.permissionError ?? undefined };
  }

  if (scope.auth.role !== "admin" && !isManagerLikeRole(scope.auth.role)) {
    return { error: tr(locale, "Seuls les administrateurs et les managers choisissent le responsable d’une sous-tâche.", "Only admins and managers can choose sub-task assignees.") };
  }

  const owner = assigneeId ? await getSubtaskOwnerCandidate(assigneeId) : null;

  if (assigneeId && !owner) {
    return { error: tr(locale, "Cette personne est introuvable.", "That person could not be found.") };
  }

  if (scope.subtask.assignee_id !== (owner?.id ?? null)) {
    await setSubtaskOwner(scope.subtask, owner, scope.ticket.title, scope.auth.profile.id);
  }

  return { success: true };
}

export async function setSubtaskDueDateAction(subtaskId: string, dueDate: string | null): Promise<SubtaskActionState> {
  const locale = await getCurrentLocale();
  if (dueDate !== null && !DATE_PATTERN.test(dueDate)) {
    return { error: tr(locale, "L’échéance n’est pas une date valide.", "The due date is not a valid date.") };
  }

  const scope = await loadSubtask(subtaskId, locale);

  if ("error" in scope || scope.permissionError) {
    return { error: scope.error ?? scope.permissionError ?? undefined };
  }

  if (scope.subtask.due_date !== dueDate) {
    await setSubtaskDueDate(scope.subtask, dueDate, scope.auth.profile.id);
  }

  return { success: true };
}

export async function reorderSubtasksAction(ticketId: string, orderedIds: string[]): Promise<SubtaskActionState> {
  const locale = await getCurrentLocale();
  if (!Array.isArray(orderedIds) || orderedIds.some((id) => typeof id !== "string")) {
    return { error: tr(locale, "Le nouvel ordre n’est pas valide.", "The new order is not valid.") };
  }

  const scope = await loadMutableTicket(ticketId, locale);

  if ("error" in scope) {
    return { error: scope.error };
  }

  const reordered = await reorderSubtasks(scope.ticket.id, orderedIds);

  if (!reordered) {
    return { error: tr(locale, "La liste des sous-tâches a changé entre-temps. Actualisez la page et réessayez.", "The sub-task list changed in the meantime. Refresh the page and try again.") };
  }

  return { success: true };
}

export async function deleteSubtaskAction(subtaskId: string): Promise<SubtaskActionState> {
  const scope = await loadSubtask(subtaskId, await getCurrentLocale());

  if ("error" in scope || scope.permissionError) {
    return { error: scope.error ?? scope.permissionError ?? undefined };
  }

  await deleteSubtask(scope.subtask, scope.auth.profile.id);

  return { success: true };
}
