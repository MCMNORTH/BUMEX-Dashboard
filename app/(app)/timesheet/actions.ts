"use server";

import { requireCurrentEntityContext, requireTimeEntityContext } from "@/lib/entities/scope";
import { createScopedNotifications } from "@/lib/notifications/service";
import { timeTab } from "@/lib/timesheet/link";
import { timesheetNotice } from "@/lib/timesheet/notices";
import { TIMESHEET_PROJECTS_SQL } from "@/lib/timesheet/service";
import { addDays, validateTimeInput, weekBounds } from "@/lib/timesheet/validation";
import { asPerson, select, selectOne, type Tx } from "@/lib/work/db";
import type { TimeInput, TimeResult } from "@/types/timesheet";

// The Temps room's actions (vanguard/one/Time.tsx), in the person's current entity. The database refuses a line in a
// sent week, in the future or beyond 24 hours a day (0008 erp.time_entry_guard), and the rules a line that is not the
// person's own. On the test floor (test, 0011) the lines are its missions', apart from the person's real week: no
// favourites and no week to send there.

const isTimesheetProject = async (tx: Tx, projectId: string, entityCode: string) =>
  Boolean(await selectOne(tx, `${TIMESHEET_PROJECTS_SQL} and e.id = $2::uuid`, [entityCode, projectId]));

const entityOf = "(select id from erp.entity where code = $ENTITY)";

const guardError = (error: unknown) => (error instanceof Error ? error.message : "");

export async function saveTimeAction(input: TimeInput, test = false): Promise<TimeResult> {
  const { auth, entityCode } = await requireTimeEntityContext(test);
  const validation = validateTimeInput(input);
  if (validation) return { error: validation };
  const minutes = Number(input.hours) * 60 + Number(input.minutes);
  const note = input.note.trim();
  const mission = input.mission.trim().replace(/\s+/g, " ");
  try {
    return await asPerson(async (tx): Promise<TimeResult> => {
      if (!(await isTimesheetProject(tx, input.project_id, entityCode))) return { error: "project" };
      // an edit carries the version it started from: a line changed meanwhile is a conflict
      const written = input.updated_at
        ? await tx.run(
            `update erp.time_entry set engagement_id = $2::uuid, work_date = $3::date, minutes = $4, description = $5, mission = $6, task_id = $9::uuid
              where id = $1::uuid and user_id = $7 and updated_at = $8::timestamptz`,
            [input.id, input.project_id, input.work_date, minutes, note, mission, auth.user.id, input.updated_at, input.task_id || null],
          )
        : await tx.run(
            `insert into erp.time_entry (id, engagement_id, user_id, work_date, minutes, description, mission, entity_id, task_id)
             values ($1::uuid, $2::uuid, $7, $3::date, $4, $5, $6, ${entityOf.replace("$ENTITY", "$8")}, $9::uuid)`,
            [input.id, input.project_id, input.work_date, minutes, note, mission, auth.user.id, entityCode, input.task_id || null],
          );
      return written ? { success: true } : { error: "conflict" };
    });
  } catch (error) {
    const message = guardError(error);
    if (message.includes("time_entry_daily_limit")) return { error: "daily_limit" };
    if (message.includes("timesheet_week_locked")) return { error: "locked" };
    if (message.includes("time_entry_future_date")) return { error: "date" };
    // a ticket of another mission (0012)
    if (message.includes("time_entry_task_mismatch")) return { error: "invalid" };
    const code = typeof error === "object" && error && "code" in error ? String((error as { code: unknown }).code) : "";
    if (code === "23505") return { error: "conflict" };
    console.error("[timesheet:save]", code || message);
    return { error: "unavailable" };
  }
}

// A line removed (a cleared cell of the week, 0013): the person's own, of a week that is not sent; an edit made
// elsewhere meanwhile is a conflict.
export async function deleteTimeAction(id: string, updatedAt: string, test = false): Promise<TimeResult> {
  const { auth } = await requireTimeEntityContext(test);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Number.isFinite(Date.parse(updatedAt))) return { error: "invalid" };
  try {
    const removed = await asPerson((tx) => tx.run("delete from erp.time_entry where id = $1::uuid and user_id = $2 and updated_at = $3::timestamptz", [id, auth.user.id, updatedAt]));
    return removed ? { success: true } : { error: "conflict" };
  } catch (error) {
    if (guardError(error).includes("timesheet_week_locked")) return { error: "locked" };
    console.error("[timesheet:delete]", guardError(error));
    return { error: "unavailable" };
  }
}

export async function copyPreviousWeekAction(targetWeek: string, test = false): Promise<{ success: true; count: number } | { error: "invalid" | "not_empty" | "no_source" | "unavailable" }> {
  const { auth, entityCode } = await requireTimeEntityContext(test);
  const target = weekBounds(targetWeek);
  const today = new Date().toISOString().slice(0, 10);
  if (!target || target.start > today) return { error: "invalid" };
  const source = weekBounds(addDays(target.start, -7));
  if (!source) return { error: "unavailable" };
  try {
    return await asPerson(async (tx) => {
      // the person's week, on every entity's missions (0015)
      const own = `from erp.time_entry t where t.user_id = $1 and t.work_date >= $2::date and t.work_date < $3::date`;
      const [{ n }] = await select<{ n: number }>(tx, `select count(*)::int as n ${own}`, [auth.user.id, target.start, target.end]);
      if (n > 0) return { error: "not_empty" as const };
      const allowed = new Set((await select<{ id: string }>(tx, TIMESHEET_PROJECTS_SQL, [entityCode])).map((project) => project.id));
      const sourceEntries = await select<{ project_id: string; work_date: string; minutes: number; mission: string; note: string; task_id: string | null }>(
        tx,
        `select t.engagement_id as project_id, t.work_date, t.minutes, t.mission, coalesce(t.description, '') as note, t.task_id ${own} order by t.work_date, t.id`,
        [auth.user.id, source.start, source.end],
      );
      const rows = sourceEntries.filter((entry) => allowed.has(entry.project_id)).map((entry) => ({ ...entry, work_date: addDays(entry.work_date, 7) }));
      if (!rows.length) return { error: "no_source" as const };
      await tx.query(
        `insert into erp.time_entry (engagement_id, user_id, work_date, minutes, description, mission, entity_id, task_id)
         select r.project_id, $2, r.work_date, r.minutes, r.note, r.mission, ${entityOf.replace("$ENTITY", "$3")},
                -- the same ticket, if it is still of that mission
                (select k.id from erp.task k where k.id = r.task_id and k.engagement_id = r.project_id)
           from jsonb_to_recordset($1::jsonb) as r(project_id uuid, work_date date, minutes integer, mission text, note text, task_id uuid)`,
        [JSON.stringify(rows), auth.user.id, entityCode],
      );
      return { success: true as const, count: rows.length };
    });
  } catch (error) {
    console.error("[timesheet:copy-week]", guardError(error));
    return { error: "unavailable" };
  }
}

export async function setMissionFavoriteAction(input: { projectId: string; mission: string; favorite: boolean }): Promise<{ success: true } | { error: "invalid" | "project" | "unavailable" }> {
  const { auth, entityCode } = await requireCurrentEntityContext();
  const mission = input.mission.trim().replace(/\s+/g, " ");
  if (!input.projectId || !mission || mission.length > 200) return { error: "invalid" };
  try {
    return await asPerson(async (tx) => {
      if (!(await isTimesheetProject(tx, input.projectId, entityCode))) return { error: "project" as const };
      if (input.favorite) {
        await tx.query(
          `insert into work.mission_favorite (user_id, engagement_id, mission, entity_id) values ($1, $2::uuid, $3, ${entityOf.replace("$ENTITY", "$4")})
           on conflict (user_id, engagement_id, mission) do nothing`,
          [auth.user.id, input.projectId, mission, entityCode],
        );
      } else {
        await tx.query("delete from work.mission_favorite where user_id = $1 and engagement_id = $2::uuid and mission = $3", [auth.user.id, input.projectId, mission]);
      }
      return { success: true as const };
    });
  } catch (error) {
    console.error("[timesheet:favorite]", guardError(error));
    return { error: "unavailable" };
  }
}

// The administrators, and the managers of an entity: who reviews its weeks.
const REVIEWERS_SQL = `select p.id from work.person p
  where work.person_role(p.id) = 'admin' or (work.person_role(p.id) = 'manager' and p.entity_code = $1)`;

export async function submitTimesheetWeekAction(week: string): Promise<{ success: true } | { error: "invalid" | "empty" | "approved" | "unavailable" }> {
  const { auth, entityCode } = await requireCurrentEntityContext();
  const bounds = weekBounds(week);
  const today = new Date().toISOString().slice(0, 10);
  if (!bounds || bounds.start > today) return { error: "invalid" };
  try {
    const outcome = await asPerson(async (tx) => {
      // the week as the person's sheet shows it: their lines on every floor's missions (0015), the test floor's apart
      // (0011). A week is the person's, whatever the floor: sent, it locks every one of them (erp.time_entry_guard), and
      // it is kept in their entity, whose managers review it (work.timesheet_week.entity_id).
      const [{ n }] = await select<{ n: number }>(
        tx,
        `select count(*)::int as n from erp.time_entry t join erp.entity x on x.id = t.entity_id
          where t.user_id = $1 and not x.is_test and t.work_date >= $2::date and t.work_date < $3::date`,
        [auth.user.id, bounds.start, bounds.end],
      );
      const current = await selectOne<{ status: string }>(tx, "select status from work.timesheet_week where user_id = $1 and week_start = $2::date", [auth.user.id, bounds.start]);
      if (!n) return "empty" as const;
      if (current?.status === "approved") return "approved" as const;
      if (current?.status === "submitted") return "unchanged" as const;
      if (current?.status === "returned") {
        await tx.query(
          `update work.timesheet_week set status = 'submitted', submitted_at = now(), reviewed_at = null, reviewed_by = null, review_note = null
            where user_id = $1 and week_start = $2::date and status = 'returned'`,
          [auth.user.id, bounds.start],
        );
      } else {
        await tx.query(
          `insert into work.timesheet_week (user_id, week_start, entity_id, status) values ($1, $2::date, ${entityOf.replace("$ENTITY", "$3")}, 'submitted')`,
          [auth.user.id, bounds.start, entityCode],
        );
      }
      return { reviewers: (await select<{ id: string }>(tx, REVIEWERS_SQL, [entityCode])).map((p) => p.id) };
    });
    if (outcome === "empty" || outcome === "approved") return { error: outcome };
    if (outcome === "unchanged") return { success: true };
    // the reviewers' notification opens the review on that week, the person's lines open (lib/timesheet/link.ts)
    await createScopedNotifications({
      userIds: outcome.reviewers,
      type: "status_change",
      ...timesheetNotice.submitted(auth.profile.full_name, bounds.start),
      entityType: "timesheet",
      entityId: timeTab("team", bounds.start, auth.user.id),
      skipUserId: auth.user.id,
    }).catch(() => console.error("[timesheet:submit-notification] failed"));
    return { success: true };
  } catch (error) {
    console.error("[timesheet:submit-week]", guardError(error));
    return { error: "unavailable" };
  }
}

// The people a reviewer may review: anyone for an administrator, their entity's people for a manager.
const reviewable = (role: string, entityCode: string, userIds: string[]) =>
  asPerson((tx) =>
    select<{ id: string; entity_code: string | null }>(
      tx,
      "select id, entity_code from work.person where id = any($1::text[]) and ($2 = 'admin' or entity_code = $3)",
      [userIds, role, entityCode],
    ),
  );

// What a review says back (asked on 2026-11-29: the screen said "approved", "returned" or "sent" whatever happened).
// forbidden: not a reviewer, or not of these people; invalid: no week, or only one's own.
export type ReviewError = "invalid" | "forbidden" | "unavailable";
export type ApproveResult = { success: true; approved: number; asked: number } | { error: ReviewError };
// reopened: the week had been approved; not_returnable: neither sent nor approved (any more)
export type ReturnResult = { success: true; reopened: boolean } | { error: ReviewError | "reason" | "not_returnable" };
// already: reminded today (one reminder per person, week and day, whoever sends it); sent: the week is sent or approved
export type RemindResult = { success: true } | { error: ReviewError | "already" | "sent" };

type Reviewed = { error: ReviewError } | { done: { user_id: string; reopened: boolean }[]; asked: number; actor: string; week: string };

async function review(userIds: string[], week: string, change: { status: "approved" | "returned"; note?: string }): Promise<Reviewed> {
  const { auth, entityCode } = await requireCurrentEntityContext();
  if (auth.role !== "admin" && auth.role !== "manager") return { error: "forbidden" };
  const bounds = weekBounds(week);
  // nobody reviews their own week (the database refuses it too: work.timesheet_week's policy)
  const ids = [...new Set(Array.isArray(userIds) ? userIds.map(String) : [])].filter((id) => id && id !== auth.user.id).slice(0, 500);
  if (!bounds || !ids.length) return { error: "invalid" };
  try {
    const allowed = (await reviewable(auth.role, entityCode, ids)).map((p) => p.id);
    if (!allowed.length) return { error: "forbidden" };
    // approving takes a sent week; returning a sent one, or an approved one, reopened for changes (asked on 2026-11-29:
    // the review offered it): its history keeps both steps (work.record_week_event) and its lines open again
    const from = change.status === "approved" ? ["submitted"] : ["submitted", "approved"];
    const done = await asPerson((tx) =>
      select<{ user_id: string; reopened: boolean }>(
        tx,
        `update work.timesheet_week w set status = $3, reviewed_at = now(), reviewed_by = $4, review_note = $5
           from (select user_id, status from work.timesheet_week where user_id = any($1::text[]) and week_start = $2::date) prev
          where w.user_id = prev.user_id and w.week_start = $2::date and w.status = any($6::text[])
          returning w.user_id, prev.status = 'approved' as reopened`,
        [allowed, bounds.start, change.status, auth.user.id, change.note ?? null, from],
      ),
    );
    return { done, asked: ids.length, actor: auth.user.id, week: bounds.start };
  } catch (error) {
    console.error(`[timesheet:${change.status}]`, guardError(error));
    return { error: "unavailable" };
  }
}

export async function approveTimesheetWeekAction(userId: string, week: string): Promise<ApproveResult> {
  return approveTimesheetWeeksAction([userId], week);
}

export async function approveTimesheetWeeksAction(userIds: string[], week: string): Promise<ApproveResult> {
  const reviewed = await review(userIds, week, { status: "approved" });
  if ("error" in reviewed) return reviewed;
  // the person's notification opens their sheet on that week
  await Promise.all(reviewed.done.map(({ user_id }) =>
    createScopedNotifications({ userIds: [user_id], type: "status_change", ...timesheetNotice.approved(reviewed.week), entityType: "timesheet", entityId: timeTab("mine", reviewed.week), skipUserId: reviewed.actor })
      .catch(() => console.error("[timesheet:approve-notification] failed"))));
  return { success: true, approved: reviewed.done.length, asked: reviewed.asked };
}

export async function returnTimesheetWeekAction(userId: string, week: string, formData: FormData): Promise<ReturnResult> {
  const reason = String(formData.get("reason") ?? "").trim().replace(/\s+/g, " ");
  if (reason.length < 3 || reason.length > 500) return { error: "reason" };
  const reviewed = await review([userId], week, { status: "returned", note: reason });
  if ("error" in reviewed) return reviewed;
  const [done] = reviewed.done;
  if (!done) return { error: "not_returnable" };
  await createScopedNotifications({ userIds: [done.user_id], type: "status_change", ...timesheetNotice.returned(reviewed.week, reason, done.reopened), entityType: "timesheet", entityId: timeTab("mine", reviewed.week), skipUserId: reviewed.actor })
    .catch(() => console.error("[timesheet:return-notification] failed"));
  return { success: true, reopened: done.reopened };
}

export async function remindTimesheetWeekAction(userId: string, week: string): Promise<RemindResult> {
  const { auth, entityCode } = await requireCurrentEntityContext();
  if (auth.role !== "admin" && auth.role !== "manager") return { error: "forbidden" };
  const bounds = weekBounds(week);
  if (!bounds || !userId || userId === auth.user.id) return { error: "invalid" };
  try {
    const [person] = await reviewable(auth.role, entityCode, [userId]);
    if (!person) return { error: "forbidden" };
    const outcome = await asPerson(async (tx) => {
      const current = await selectOne<{ status: string }>(tx, "select status from work.timesheet_week where user_id = $1 and week_start = $2::date", [userId, bounds.start]);
      if (current?.status === "submitted" || current?.status === "approved") return "sent" as const;
      // one reminder per person, week and day, whoever sends it (work.timesheet_reminder's key)
      const sent = await tx.run(
        `insert into work.timesheet_reminder (user_id, week_start, entity_id, sent_by)
         values ($1, $2::date, (select id from erp.entity where code = $3), $4) on conflict do nothing`,
        [userId, bounds.start, person.entity_code, auth.user.id],
      );
      return sent ? (current?.status === "returned" ? "returned" as const : "open" as const) : "already" as const;
    });
    if (outcome === "sent" || outcome === "already") return { error: outcome };
    await createScopedNotifications({ userIds: [userId], type: "deadline", ...timesheetNotice.reminder(bounds.start, outcome === "returned"), entityType: "timesheet", entityId: timeTab("mine", bounds.start), skipUserId: auth.user.id })
      .catch(() => console.error("[timesheet:reminder-notification] failed"));
    return { success: true };
  } catch (error) {
    console.error("[timesheet:reminder]", guardError(error));
    return { error: "unavailable" };
  }
}
