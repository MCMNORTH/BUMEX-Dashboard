import { weekBounds } from "./validation";

// A week of the Temps room by address (asked on 2026-11-29): /vanguard?room=time&tab=<view>[:<YYYY-MM-DD>[:<person>]].
//   mine:2026-11-23           my timesheet, on that week
//   team:2026-11-23           the review (Mon équipe / Toute l'entreprise), on that week
//   team:2026-11-23:<person>  the review on that week, that person's lines open
//   team, calendar, mine      the tab, on the current week
// A timesheet notification's subject (work.notification.subject_id) is such a tab, so it opens on its week
// (lib/notifications/helpers.ts); older ones hold a person's id and open the room.

export type TimeView = "mine" | "team" | "calendar";
export type TimeTab = { view: TimeView; week: string | null; person: string | null };

const PERSON = /^[A-Za-z0-9_-]{1,128}$/;

/** The view, week (its Monday) and person a tab names; null for anything else (a "log:" tab, a person's id). */
export function parseTimeTab(tab: string | null | undefined): TimeTab | null {
  if (!tab) return null;
  const [view, date, person, ...rest] = tab.split(":");
  if (rest.length || (view !== "mine" && view !== "team" && view !== "calendar")) return null;
  if (date === undefined) return { view, week: null, person: null };
  const bounds = view === "calendar" ? null : weekBounds(date);
  if (!bounds) return null;
  if (person !== undefined && (view !== "team" || !PERSON.test(person))) return null;
  return { view, week: bounds.start, person: person ?? null };
}

/** The tab of a week: "team:2026-11-23", "team:2026-11-23:<person>", "mine:2026-11-23". */
export function timeTab(view: "mine" | "team", week: string, person?: string | null): string {
  const monday = weekBounds(week)?.start ?? week;
  return person && view === "team" && PERSON.test(person) ? `${view}:${monday}:${person}` : `${view}:${monday}`;
}

/** The address of a tab of the Temps room. */
export const timeRoomLink = (tab?: string | null) => (tab ? `/vanguard?room=time&tab=${encodeURIComponent(tab)}` : "/vanguard?room=time");
