import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Room } from '../i18n';
import { useStore } from '../store';
import { knownTab } from './tabs';

// [bumex-one] A tab picked in a room is the room's (ui.tab), as the Missions room did first (2026-11-30, the
// documentation's findings 6, 32, 39, 76): the address (?room=…&tab=…), Back and the header's "?" (PageRefresh) know
// it. A plain tab only rewrites the current history entry (one/back.ts); a detail page (a tab with a ":") adds one.
export function rememberTab(tab: string | null) {
  const { ui, setUi } = useStore.getState();
  if ((ui.tab ?? null) !== tab) setUi({ tab });
}

/**
 * A room's tabs, kept in the room (the screen) and in the store (ui.tab): the tab asked first (`initialTab`: a link, a
 * list, Back) if the room has it, else `fallback`; another tab asked while the room is open is shown, an unknown one
 * changes nothing. The setter returned writes both, whether a tab is clicked or the room moves to another one itself
 * (« Payer » opens the payments tab). It also tells the header's "?" which tab is shown (useShowTab).
 */
export function useRoomTab<T extends string>(room: Room, initialTab: string | null | undefined, tabs: readonly T[], fallback: T, page?: RegExp): [T, (next: T) => void] {
  const [tab, setTab] = useState<T>(knownTab(initialTab, tabs, page) ?? fallback);
  // another tab asked while the room is open (a link, Back): shown when the room has it
  const [seen, setSeen] = useState(initialTab);
  if (initialTab !== seen) {
    setSeen(initialTab);
    const asked = knownTab(initialTab, tabs, page);
    if (asked) setTab(asked);
  }
  useShowTab(room, tab);
  const pick = (next: T) => { setTab(next); rememberTab(next); };
  return [tab, pick];
}

// [bumex-one] The tab a room shows, for the header's "?" (2026-11-30): a room opened without a tab (ui.tab empty) shows
// its default one, which only the room knows (the Accounting room without a chart opens on it, the Tasks room on the
// view chosen last, a ticket over its list…). The room says it here while it shows it; the header reads it.
export interface ShownTab { room: Room; tab: string | null }
let shown: ShownTab | null = null;
const watchers = new Set<() => void>();
export function showTab(next: ShownTab | null) {
  if (shown?.room === next?.room && shown?.tab === next?.tab) return;
  shown = next;
  watchers.forEach((w) => w());
}
export const shownTab = () => shown;

/** Said by a room while it shows `tab` (its own state); taken back when it closes. */
export function useShowTab(room: Room, tab: string | null) {
  useEffect(() => {
    showTab({ room, tab });
    return () => { if (shown?.room === room && shown.tab === tab) showTab(null); };
  }, [room, tab]);
}

/** The tab `room` shows: what the room said (useShowTab), else the store's (ui.tab). */
export function useShownTab(room: Room | null): string | null {
  const said = useSyncExternalStore(
    (notify) => { watchers.add(notify); return () => watchers.delete(notify); },
    shownTab,
    () => null,
  );
  const asked = useStore((s) => s.ui.tab ?? null);
  return said && said.room === room ? said.tab : asked;
}
