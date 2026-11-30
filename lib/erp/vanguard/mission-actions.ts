"use server";

import type { Engagement } from "@/lib/erp/engine";
import { requireErpAccess } from "@/lib/erp/server";
import { loadVanguard, type VanguardResult } from "@/lib/erp/vanguard/run";
import { moduleTables, readTable } from "@/lib/erp/vanguard/tables";
import { getCurrentLocale } from "@/lib/i18n/server";
import { validateProjectValues } from "@/lib/projects/form";
import { TeamRefusal, addProjectMember, removeProjectMember } from "@/lib/projects/members";
import { createProject, setMissionTerms, updateProject } from "@/lib/projects/service";
import { asPerson, select, selectOne } from "@/lib/work/db";
import type { BumexEntityCode } from "@/types/entity";
import type { ProjectFormValues } from "@/types/project";

// Vanguard's Missions room creates and edits missions (erp.engagement, every kind of project): the project's fields and
// its activity, notifications and default board (lib/projects/service.ts), its team (lib/projects/members.ts), and the
// ERP's own fields of the mission (fee type, hours budget).

export type MissionInput = ProjectFormValues & {
  project_id?: string;
  entity_id: string; // the ERP entity (Vanguard's floor)
  member_ids: string[];
  fee_type: "fixed" | "time";
  budget_hours: string;
};

export type MissionOptions = {
  clients: { id: string; name: string }[];
  // with their entity (its name), and whether it is the mission's: the team picker shows the mission's floor first
  people: { id: string; name: string; entity: string | null; here: boolean }[];
  me: string;
};

// A mission's id, or the id its project had in BUMEX One (an old link, an e-mail sent before the move).
export async function resolveMissionId(id: string): Promise<string | null> {
  if (!id) return null;
  const row = await asPerson((tx) =>
    selectOne<{ id: string }>(tx, "select id from erp.engagement where id::text = $1 or bumex_project_id = $1 order by (id::text = $1) desc limit 1", [id]),
  ).catch(() => null);
  return row?.id ?? null;
}

// Who may create and edit missions, by ERP role: partners, the finance lead and the administrator any mission of
// the entities they see; managers the missions they lead (before and after the change). A refusal says which rule
// stopped the person (2026-11-29: a manager who handed their mission to someone else was told only "your role").
async function missionAccess(input: MissionInput) {
  const { auth, access } = await requireErpAccess();
  const fr = (await getCurrentLocale()) === "fr";
  const say = (f: string, e: string) => (fr ? f : e);
  let refusal: string | null = null;
  if (["admin", "partner", "raf"].includes(access.role)) refusal = null;
  else if (access.role !== "manager") {
    refusal = say(
      "Votre rôle ERP ne permet pas de créer ou modifier une mission : c’est le travail des associés, du RAF, de l’administrateur et des managers.",
      "Your ERP role cannot create or edit missions: partners, the finance manager, the administrator and managers do.",
    );
  } else if (input.project_id && (await missionDetailsAction(input.project_id))?.owner_id !== auth.profile.id) {
    refusal = say("En tant que manager, vous ne modifiez que les missions dont vous êtes le responsable.", "As a manager, you edit only the missions you lead.");
  } else if (input.owner_id !== auth.profile.id) {
    refusal = input.project_id
      ? say(
          "En tant que manager, vous ne pouvez pas confier votre mission à quelqu’un d’autre : gardez-vous comme responsable, ou demandez à un associé, au RAF ou à l’administrateur de changer le responsable.",
          "As a manager, you cannot hand your mission to someone else: keep yourself as the lead, or ask a partner, the finance manager or the administrator to change the lead.",
        )
      : say(
          "En tant que manager, vous créez les missions dont vous êtes le responsable : choisissez-vous comme responsable (un associé, le RAF ou l’administrateur pourra ensuite la confier à quelqu’un d’autre).",
          "As a manager, you create the missions you lead: choose yourself as the lead (a partner, the finance manager or the administrator can hand it to someone else afterwards).",
        );
  }
  return { auth, access, fr, refusal };
}

// on a floor, its kind of clients: a test mission takes the test floor's, a real one the real ones (0011)
export async function missionOptionsAction(entityId?: string | null): Promise<MissionOptions> {
  const { auth } = await requireErpAccess();
  const { clients, people } = await asPerson(async (tx) => ({
    clients: await select<{ id: string; name: string }>(
      tx,
      "select id, name from work.client where $1::uuid is null or is_test = erp.is_test_entity($1::uuid) order by name",
      [entityId ?? null],
    ),
    people: await select<{ id: string; name: string; entity: string | null; here: boolean }>(
      tx,
      `select p.id, coalesce(nullif(trim(p.full_name), ''), p.email) as name, e.name as entity, coalesce(e.id = $1::uuid, false) as here
         from work.person p left join erp.entity e on e.code = p.entity_code
        order by p.full_name`,
      [entityId ?? null],
    ),
  }));
  return { clients, people, me: auth.profile.id };
}

// What the edit form starts from: the mission, its team and its ERP fields.
export async function missionDetailsAction(projectId: string): Promise<Omit<MissionInput, "entity_id"> | null> {
  await requireErpAccess();
  const id = await resolveMissionId(projectId);
  if (!id) return null;
  type Row = Record<string, string | number | null> & { member_ids: string[] };
  const mission = await asPerson((tx) =>
    selectOne<Row>(
      tx,
      `select e.id, e.name, e.client_id, e.description, e.owner_id, case when e.status = 'planned' then 'draft' else e.status::text end as status,
              e.start_date, e.deadline as end_date, e.fixed_fee::float8 as budget_amount, e.priority, coalesce(e.project_kind, 'client_mission') as project_kind,
              e.manual_progress, e.fee_type, e.budget_hours::float8 as budget_hours,
              coalesce((select array_agg(s.user_id order by s.user_id) from erp.engagement_staff s where s.engagement_id = e.id), '{}') as member_ids
         from erp.engagement e where e.id = $1::uuid`,
      [id],
    ),
  );
  if (!mission) return null;
  const text = (value: string | number | null | undefined) => (value === null || value === undefined ? "" : String(value));
  return {
    project_id: id,
    name: text(mission.name),
    client_id: text(mission.client_id),
    description: text(mission.description),
    owner_id: text(mission.owner_id),
    status: (mission.status as ProjectFormValues["status"]) ?? "active",
    start_date: text(mission.start_date),
    end_date: text(mission.end_date),
    budget_amount: text(mission.budget_amount),
    priority: (mission.priority as ProjectFormValues["priority"]) ?? "",
    project_kind: (mission.project_kind as ProjectFormValues["project_kind"]) ?? "client_mission",
    manual_progress: text(mission.manual_progress),
    member_ids: mission.member_ids,
    fee_type: (mission.fee_type as MissionInput["fee_type"]) ?? "fixed",
    budget_hours: text(mission.budget_hours),
  };
}

export async function saveMissionAction(input: MissionInput): Promise<VanguardResult & { projectId?: string }> {
  const { auth, access, fr, refusal } = await missionAccess(input);
  const refuse = (error: string) => ({ ok: false as const, error });
  if (refusal) return refuse(refusal);
  // the floor's entity, among those the person sees
  const entity = await asPerson((tx) =>
    selectOne<{ code: BumexEntityCode }>(tx, "select code from erp.entity where id = $1::uuid and erp.can_see_entity(id)", [input.entity_id]),
  );
  if (!entity) return refuse(fr ? "Entité non autorisée." : "Entity not allowed.");
  const values: ProjectFormValues = {
    name: input.name.trim(),
    client_id: input.client_id,
    description: input.description.trim(),
    owner_id: input.owner_id,
    status: input.status,
    start_date: input.start_date,
    end_date: input.end_date,
    budget_amount: input.budget_amount.trim(),
    priority: input.priority,
    project_kind: input.project_kind,
    manual_progress: input.manual_progress.trim(),
  };
  const invalid = validateProjectValues(values, fr ? "fr" : "en");
  const hours = input.budget_hours.trim() === "" ? null : Number(input.budget_hours.replace(",", "."));
  if (invalid) return refuse(invalid);
  if (hours !== null && !(hours >= 0)) return refuse(fr ? "Le budget d'heures est un nombre positif." : "The hours budget is a positive number.");

  let projectId = input.project_id;
  try {
    if (projectId) await updateProject(projectId, values, auth.profile.id);
    else projectId = await createProject(values, auth.profile.id, entity.code);

    const id = projectId;
    const current = await asPerson((tx) => select<{ user_id: string }>(tx, "select user_id from erp.engagement_staff where engagement_id = $1::uuid", [id]));
    const before = new Set(current.map((m) => m.user_id));
    const after = new Set(input.member_ids);
    for (const person of after) if (!before.has(person)) await addProjectMember(id, person, auth.profile.id);
    for (const person of before) if (!after.has(person)) await removeProjectMember(id, person, auth.profile.id);
    await asPerson((tx) => setMissionTerms(tx, id, input.fee_type, hours));
  } catch (error) {
    // the team's refusals say why (a shareholder, someone inactive: lib/projects/members.ts)
    if (error instanceof TeamRefusal) return refuse(fr ? error.fr : error.en);
    console.error("[erp:missions] save", error instanceof Error ? error.message : error);
    return refuse(fr ? "La mission n'a pas pu être enregistrée." : "The mission could not be saved.");
  }

  return { ok: true, projectId, ...(await loadVanguard(auth.profile, access)) };
}

/** A cancelled mission as the Missions room lists it: the state's record of a mission (lib/erp/vanguard/tables.ts). */
export type CancelledMission = Omit<Engagement, "status"> & { status: "cancelled" } & Record<string, unknown>;

// The floor's cancelled missions. The state leaves them out (tables.ts: the books, the planning and the alerts know
// only live missions); the Missions room lists them apart, under « Annulées », where they are reactivated (2026-11-29:
// a cancelled mission was listed nowhere and could never come back).
export async function cancelledMissionsAction(entityId: string): Promise<CancelledMission[]> {
  await requireErpAccess();
  const spec = moduleTables.find((s) => s.collection === "engagements")!;
  const rows = await asPerson((tx) => readTable<CancelledMission>(tx, { ...spec, where: "t.status = 'cancelled' and erp.can_see_entity(t.entity_id)" }));
  return rows.filter((m) => m.entityId === entityId);
}

// A cancelled mission back to « En cours », through the form's own save: the same rules, history and notifications.
export async function reactivateMissionAction(projectId: string): Promise<VanguardResult & { projectId?: string }> {
  const fr = (await getCurrentLocale()) === "fr";
  const details = await missionDetailsAction(projectId);
  const row = details?.project_id
    ? await asPerson((tx) => selectOne<{ entity_id: string; status: string }>(tx, "select entity_id, status::text as status from erp.engagement where id = $1::uuid", [details.project_id]))
    : null;
  if (!details || !row) return { ok: false, error: fr ? "Cette mission n'existe plus ou ne vous est pas accessible." : "This mission no longer exists or is not open to you." };
  if (row.status !== "cancelled") return { ok: false, error: fr ? "Cette mission n’est pas annulée." : "This mission is not cancelled." };
  return saveMissionAction({ ...details, status: "active", entity_id: row.entity_id });
}
