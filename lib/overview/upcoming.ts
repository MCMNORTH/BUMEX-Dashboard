// The next deadlines of an overview (lib/overview/service.ts; My day, lib/erp/vanguard/myday-actions.ts): soonest
// first, and what the screen does not show left out before the list is cut (cut first, an admin's or a manager's
// finance deadlines took places that My day then hid: fewer than eight were left, 2026-11-29).
export const UPCOMING_LIMIT = 8;

export function nextDeadlines<T extends { date: string; kind: string }>(items: T[], kinds?: readonly T["kind"][], limit = UPCOMING_LIMIT): T[] {
  return items
    .filter((item) => !kinds || kinds.includes(item.kind))
    .sort((left, right) => left.date.localeCompare(right.date))
    .slice(0, limit);
}
