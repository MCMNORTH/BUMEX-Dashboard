// [bumex-one] A room's tab as asked (ui.tab: a link's ?tab=, a list, Back; 2026-11-29): one the room has, or null. An
// unknown one (?room=missions&tab=foo) opens the room on its default tab, never on an empty sheet with no tab chosen.
// `page`: the room's detail pages (mission:<id>, client:<id>…), which are not in its list of tabs.
export function knownTab<T extends string>(asked: string | null | undefined, tabs: readonly T[], page?: RegExp): T | null {
  if (!asked) return null;
  return (tabs as readonly string[]).includes(asked) || page?.test(asked) ? (asked as T) : null;
}

// The rooms' tabs written into the store (ui.tab) and the tab a room shows: one/room-tab.ts (2026-11-30). This file
// stays free of the store, so the tests can read it.
