import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import type { Room } from '../i18n';
import { useStore } from '../store';

// The browser's Back goes back one screen inside the app instead of leaving it (docs/plans/mobile-tablet.md, step 4):
// on a phone (its Back gesture, Android's Back button, the app installed on the home screen), and on a PC too.
//
// - A screen is a floor + a room + a detail page (a tab with a ":": ticket:…, mission:…, client:…, person:…): opening
//   one adds a history entry; changing a plain tab only rewrites the current one.
// - A layer is something opened over a screen that Back should close: a ticket opened from a list, a sheet, a dialog
//   (useBackLayer). It adds an entry while open; closing it by hand takes that entry back off.
// - Back restores the screen of the entry it lands on and closes the layers above it.
//
// The address stays /vanguard: Next (16) keeps its own data in each entry (copied by its pushState), so Back to one of
// ours re-renders nothing and never reloads the page.
//
// 2026-11-29 (the documentation's findings): a detail page's own Back (its breadcrumb, its back arrow) goes back to its
// room's list without adding an entry (leavePage), and a link opening a detail page puts the room's list underneath it
// (openLink), so Back and Escape lead to that list rather than to the Overview.

interface Snap { entityId: string | null; room: Room | null; tab: string | null; depth: number; layer?: string }

const detail = (tab: string | null | undefined) => (tab && tab.includes(':') ? tab : '');
const keyOf = (s: { entityId: string | null; room: Room | null; tab: string | null | undefined }) => `${s.entityId}|${s.room}|${detail(s.tab)}`;

let depth = 0; // this entry's place: 0 = where the app was opened
let ignorePops = 0; // our own history.back() calls (a layer closed by hand)
let deferred: (() => void)[] = []; // what waits for those to land
const layers: { id: string; depth: number; close: () => void }[] = [];
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());
const trail: (Snap | undefined)[] = []; // what our entries show, by their place (the one under a detail page: leavePage)
let running = false; // the history is followed (startRoomHistory)
let replacing = false; // a screen changed in place (inPlace): its entry is rewritten, none added
let linked: { room: Room; tab: string } | null = null; // a link's detail page, opened over its list once the history runs

const current = (): Snap => {
  const ui = useStore.getState().ui;
  return { entityId: ui.entityId, room: ui.room, tab: ui.tab ?? null, depth };
};
// the entry at `snap.depth` is this one; those after it are gone (a new entry, or the last one rewritten)
function remember(snap: Snap) {
  trail[snap.depth] = snap;
  trail.length = snap.depth + 1;
}
function push(snap: Omit<Snap, 'depth'>) {
  const run = () => {
    depth += 1;
    const entry = { ...snap, depth };
    window.history.pushState({ vg: entry }, '');
    remember(entry);
    changed();
  };
  if (ignorePops) deferred.push(run);
  else run();
}

// Changes the screen without adding an entry: the current one is rewritten with it. `arrived`: the change is a link's,
// on the entry the link arrived on — a new entry of the router's (a link followed inside the app) has none of ours yet
// and is one place further.
function inPlace(change: () => void, arrived = false) {
  if (!running) { change(); return; } // the history starts on this screen (startRoomHistory)
  const added = arrived && !window.history.state?.vg;
  replacing = true;
  try {
    change();
  } finally {
    replacing = false;
  }
  const write = () => {
    if (added) depth += 1;
    const entry = current();
    window.history.replaceState({ ...window.history.state, vg: entry }, '');
    remember(entry);
    changed();
  };
  if (ignorePops) deferred.push(write);
  else write();
}

/** Whether Back stays inside the app (the phone header's Back arrow shows then). */
export function useCanGoBack(): boolean {
  return useSyncExternalStore(
    (notify) => { listeners.add(notify); return () => listeners.delete(notify); },
    () => depth > 0,
    () => false,
  );
}

/** Back, inside the app: one screen or one layer. */
export function goBack() {
  if (depth > 0) window.history.back();
}

/**
 * Escape on the page (ui/Header.tsx, 2026-11-29): back one level, as Back does, when the room has one open — a layer
 * (a ticket opened from a board or a list, a person, a sheet) or a detail page (a tab with a ":": ticket:…, mission:…,
 * client:…, person:…). True when it went back; false when there is neither, or nothing to go back to (the room may
 * close then).
 */
export function backOneLevel(): boolean {
  if (depth === 0 || !(layers.length > 0 || detail(useStore.getState().ui.tab))) return false;
  window.history.back();
  return true;
}

/**
 * A detail page's own Back (the mission page's « Missions » and « Retour aux missions », a client's or a contract's back
 * arrow; 2026-11-29): back to the room's list. Back one entry, as the browser's Back, when the entry underneath is that
 * list (the page was opened from it); otherwise the list takes the page's place in its entry (`list`: the tab it opens
 * on), so the browser's Back never reopens the page just closed, and a page opened from elsewhere still leads to its list.
 */
export function leavePage(list: string | null = null) {
  const ui = useStore.getState().ui;
  const under = depth > 0 ? trail[depth - 1] : undefined;
  if (detail(ui.tab) && !layers.length && !ignorePops && under && !under.layer && under.entityId === ui.entityId && under.room === ui.room && !detail(under.tab)) {
    window.history.back();
    return;
  }
  inPlace(() => useStore.getState().setUi({ tab: list }));
}

/**
 * A link's screen (components/vanguard/vanguard-shell.tsx: an address, a notification, BUMEX One's old pages): it takes
 * the place of the entry the link arrived on, on `entityId`'s floor when given. A detail page (a tab with a ":") opens
 * over its room's list, so Back and Escape lead to that list (2026-11-29); `list: false` opens it alone.
 */
export function openLink(room: Room, tab: string | null, options: { entityId?: string | null; list?: boolean } = {}) {
  const page = options.list === false ? '' : detail(tab);
  const open = () => {
    const s = useStore.getState();
    if (options.entityId && options.entityId !== s.ui.entityId) s.goFloor(options.entityId);
    useStore.getState().openRoom(room, page ? null : tab);
  };
  if (!running) {
    open();
    linked = page ? { room, tab: page } : null; // opened once the history starts, over the list
    return;
  }
  inPlace(open, true);
  if (page) useStore.getState().openRoom(room, page);
}

/** Mounted once (vanguard/App.tsx): the screens into the browser's history, and Back out of it. */
export function useRoomHistory() {
  useEffect(() => startRoomHistory(), []);
}

/** What useRoomHistory runs (and the tests): follows the screens and Back; returns the stop. */
export function startRoomHistory(): () => void {
  let restoring = false;
  const start = window.history.state?.vg as Snap | undefined;
  depth = start?.depth ?? 0;
  let last = current();
  let lastKey = keyOf(last);
  window.history.replaceState({ ...window.history.state, vg: { ...last, depth } }, '');
  trail[depth] = { ...last, depth }; // what lies under it is kept when known (the same page's history, remounted)
  changed();

  const unsubscribe = useStore.subscribe((s) => {
    const ui = s.ui;
    if (ui.entityId === last.entityId && ui.room === last.room && (ui.tab ?? null) === last.tab) return;
    const key = keyOf({ entityId: ui.entityId, room: ui.room, tab: ui.tab });
    last = { entityId: ui.entityId, room: ui.room, tab: ui.tab ?? null, depth };
    if (restoring || replacing || ui.switching || !s.loadedAt) { lastKey = key; return; }
    if (key !== lastKey) push({ entityId: ui.entityId, room: ui.room, tab: ui.tab ?? null });
    else if (!ignorePops) {
      const entry = { ...(window.history.state?.vg ?? {}), tab: ui.tab ?? null };
      window.history.replaceState({ ...window.history.state, vg: entry }, '');
      if (trail[depth]) trail[depth] = { ...trail[depth]!, tab: ui.tab ?? null };
    }
    lastKey = key;
  });

  const onPop = (event: PopStateEvent) => {
    const vg = event.state?.vg as Snap | undefined;
    depth = vg?.depth ?? 0;
    if (vg) trail[depth] = vg;
    if (ignorePops) {
      ignorePops -= 1;
      if (!ignorePops) { const run = deferred; deferred = []; run.forEach((f) => f()); }
      changed();
      return;
    }
    // the layers above this entry close
    for (let i = layers.length - 1; i >= 0; i--) if (layers[i].depth > depth) layers.splice(i, 1)[0].close();
    // and its screen comes back
    const s = useStore.getState();
    const target = vg ?? { entityId: s.ui.entityId, room: null, tab: null, depth: 0 };
    if (keyOf(target) !== keyOf({ entityId: s.ui.entityId, room: s.ui.room, tab: s.ui.tab }) || (s.ui.tab ?? null) !== target.tab) {
      restoring = true;
      try {
        s.setUi({ entityId: target.entityId ?? s.ui.entityId, room: target.room, tab: target.tab });
      } finally {
        restoring = false;
      }
    }
    last = current();
    lastKey = keyOf(last);
    changed();
  };
  window.addEventListener('popstate', onPop);
  running = true;
  // a link's detail page, asked before the history started: over the list it opened (openLink)
  const link = linked;
  linked = null;
  if (link && useStore.getState().ui.room === link.room) useStore.getState().openRoom(link.room, link.tab);
  return () => {
    running = false;
    unsubscribe();
    window.removeEventListener('popstate', onPop);
  };
}

/** While `open`, Back closes it (calls `close`) instead of leaving the screen. */
export function useBackLayer(open: boolean, close: () => void) {
  const id = useId();
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });
  useEffect(() => {
    if (!open) return;
    const layer = { id, depth: 0, close: () => closeRef.current() };
    const run = () => {
      depth += 1;
      layer.depth = depth;
      layers.push(layer);
      const entry = { ...current(), layer: id };
      window.history.pushState({ vg: entry }, '');
      remember(entry);
      changed();
    };
    if (ignorePops) deferred.push(run);
    else run();
    return () => {
      const i = layers.indexOf(layer);
      if (i < 0) { deferred = deferred.filter((f) => f !== run); return; } // closed by Back, or never pushed
      layers.splice(i, 1);
      // closed by hand: its entry comes off, if it is still the last one
      if ((window.history.state?.vg as Snap | undefined)?.layer === id) {
        ignorePops += 1;
        window.history.back();
      }
    };
  }, [open, id]);
}
