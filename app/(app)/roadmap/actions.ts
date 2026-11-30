"use server";

import { redirect } from "next/navigation";

import { requireRouteAccess } from "@/lib/auth/server";
import { isManagerLikeRole } from "@/lib/auth/permissions";
import { getCurrentLocale } from "@/lib/i18n/server";
import { getProjectById } from "@/lib/projects/service";
import {
  MilestoneRefusal,
  completeMilestone,
  createMilestone,
  deleteMilestone,
  updateMilestone,
} from "@/lib/roadmap/service";
import type { MilestoneFormValues, MilestoneStatus } from "@/types/milestone";

export type MilestoneActionState = {
  error?: string;
};

type Locale = "en" | "fr";
// a refusal in the person's language (Vanguard's FR/EN switch sets the cookie getCurrentLocale() reads; 2026-11-29)
const tr = (locale: Locale, fr: string, en: string) => (locale === "fr" ? fr : en);
const notLead = (locale: Locale) =>
  tr(locale, "Seuls l’administrateur et le responsable de la mission gèrent ses jalons.", "Only the administrator and the mission’s lead manage its milestones.");
const notAllowed = (locale: Locale) =>
  tr(locale, "Votre rôle ne permet pas de gérer les jalons : c’est le travail de l’administrateur et des managers.", "Your role cannot manage milestones: the administrator and managers do.");

// what the milestone's service refused, said in the person's language; anything else, plainly (its detail to the log)
function failure(error: unknown, locale: Locale, fr = "Le jalon n’a pas pu être enregistré.", en = "The milestone could not be saved.") {
  if (error instanceof MilestoneRefusal) return tr(locale, error.fr, error.en);
  console.error("[roadmap]", error instanceof Error ? error.message : error);
  return tr(locale, fr, en);
}

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseMilestoneFormData(formData: FormData): MilestoneFormValues {
  return {
    project_id: getString(formData, "project_id"),
    title: getString(formData, "title"),
    description: getString(formData, "description"),
    status: getString(formData, "status") as MilestoneStatus,
    due_date: getString(formData, "due_date"),
    owner_id: getString(formData, "owner_id"),
  };
}

function validate(values: MilestoneFormValues, locale: Locale) {
  if (!values.project_id || !values.title || !values.status || !values.due_date) {
    return tr(locale, "La mission, le titre, le statut et l’échéance sont obligatoires.", "The mission, title, status and due date are required.");
  }

  return null;
}

function getRedirectTarget(formData: FormData) {
  const target = getString(formData, "redirect_to");

  if (!target.startsWith("/")) {
    return "/roadmap";
  }

  return target;
}

async function canManageRoadmapProject(projectId: string, userId: string, role: "admin" | "manager" | "supervisor" | "employee" | "shareholder") {
  if (role === "admin") {
    return true;
  }

  if (!isManagerLikeRole(role)) {
    return false;
  }

  const project = await getProjectById(projectId);

  return project?.owner_id === userId;
}

export async function createMilestoneAction(
  _prevState: MilestoneActionState,
  formData: FormData,
): Promise<MilestoneActionState> {
  const auth = await requireRouteAccess("roadmap");
  const locale = await getCurrentLocale();

  if (auth.role !== "admin" && !isManagerLikeRole(auth.role)) {
    return { error: notAllowed(locale) };
  }

  const values = parseMilestoneFormData(formData);
  const redirectTo = getRedirectTarget(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  if (!(await canManageRoadmapProject(values.project_id, auth.profile.id, auth.role))) {
    return { error: notLead(locale) };
  }

  await createMilestone(values, auth.profile.id);
  redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-created`);
}

export async function updateMilestoneAction(
  _prevState: MilestoneActionState,
  formData: FormData,
): Promise<MilestoneActionState> {
  const auth = await requireRouteAccess("roadmap");
  const locale = await getCurrentLocale();
  const milestoneId = getString(formData, "milestone_id");

  if (auth.role !== "admin" && !isManagerLikeRole(auth.role)) {
    return { error: notAllowed(locale) };
  }

  if (!milestoneId) {
    return { error: tr(locale, "Identifiant du jalon manquant.", "Missing milestone identifier.") };
  }

  const values = parseMilestoneFormData(formData);
  const redirectTo = getRedirectTarget(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  if (!(await canManageRoadmapProject(values.project_id, auth.profile.id, auth.role))) {
    return { error: notLead(locale) };
  }

  try {
    await updateMilestone(milestoneId, values, auth.profile.id);
  } catch (error) {
    return { error: failure(error, locale) };
  }
  redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-updated`);
}

export async function deleteMilestoneAction(formData: FormData) {
  const auth = await requireRouteAccess("roadmap");
  const milestoneId = getString(formData, "milestone_id");
  const projectId = getString(formData, "project_id");
  const redirectTo = getRedirectTarget(formData);

  if (!milestoneId || !projectId) {
    redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-delete-error`);
  }

  if (!(await canManageRoadmapProject(projectId, auth.profile.id, auth.role))) {
    redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-delete-error`);
  }

  await deleteMilestone(milestoneId);

  redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-deleted`);
}

export async function completeMilestoneAction(formData: FormData) {
  const auth = await requireRouteAccess("roadmap");
  const milestoneId = getString(formData, "milestone_id");
  const projectId = getString(formData, "project_id");
  const redirectTo = getRedirectTarget(formData);

  if (!milestoneId || !projectId) {
    redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-update-error`);
  }

  if (!(await canManageRoadmapProject(projectId, auth.profile.id, auth.role))) {
    redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-update-error`);
  }

  await completeMilestone(milestoneId, auth.profile.id);
  redirect(`${redirectTo}${redirectTo.includes("?") ? "&" : "?"}toast=milestone-completed`);
}

// ---- BUMEX Vanguard (vanguard/one/Milestones.tsx): the same rules, an answer instead of a redirect ----

/** Creates (no milestone_id) or updates (milestone_id) a milestone. */
export async function saveMilestoneAction(formData: FormData): Promise<MilestoneActionState & { success?: boolean }> {
  const auth = await requireRouteAccess("roadmap");
  const locale = await getCurrentLocale();
  const milestoneId = getString(formData, "milestone_id");

  if (auth.role !== "admin" && !isManagerLikeRole(auth.role)) {
    return { error: notAllowed(locale) };
  }

  const values = parseMilestoneFormData(formData);
  const validationError = validate(values, locale);

  if (validationError) {
    return { error: validationError };
  }

  if (!(await canManageRoadmapProject(values.project_id, auth.profile.id, auth.role))) {
    return { error: notLead(locale) };
  }

  // a refusal of the rules is said as such, not as a server out of reach (vanguard/one/Milestones.tsx)
  try {
    if (milestoneId) await updateMilestone(milestoneId, values, auth.profile.id);
    else await createMilestone(values, auth.profile.id);
  } catch (error) {
    return { error: failure(error, locale) };
  }
  return { success: true };
}

/** Completes ("complete") or deletes ("delete") a milestone of a project the person manages. */
export async function changeMilestoneAction(milestoneId: string, projectId: string, change: "complete" | "delete"): Promise<MilestoneActionState & { success?: boolean }> {
  const auth = await requireRouteAccess("roadmap");
  const locale = await getCurrentLocale();

  if (!milestoneId || !projectId) {
    return { error: tr(locale, "Identifiant du jalon manquant.", "Missing milestone identifier.") };
  }

  if (!(await canManageRoadmapProject(String(projectId), auth.profile.id, auth.role))) {
    return { error: auth.role === "admin" || isManagerLikeRole(auth.role) ? notLead(locale) : notAllowed(locale) };
  }

  try {
    if (change === "complete") await completeMilestone(String(milestoneId), auth.profile.id);
    else await deleteMilestone(String(milestoneId));
  } catch (error) {
    return { error: failure(error, locale, "Le jalon n’a pas changé.", "The milestone did not change.") };
  }
  return { success: true };
}
