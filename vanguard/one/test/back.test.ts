import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Room } from '../../i18n';

// one/back.ts with the browser's history and the store stood in for: what a detail page's own Back and a link do to
// the history (2026-11-29, the documentation's findings)

vi.mock('../../store', async () => {
  const { create } = await import('zustand');
  type Ui = { entityId: string | null; room: Room | null; tab: string | null; switching: null };
  type Store = { loadedAt: number; ui: Ui; setUi: (patch: Partial<Ui>) => void; openRoom: (room: Room | null, tab?: string | null) => void; goFloor: (entityId: string) => void };
  const useStore = create<Store>((set) => ({
    loadedAt: 1,
    ui: { entityId: 'AUD', room: null, tab: null, switching: null },
    setUi: (patch) => set((s) => ({ ui: { ...s.ui, ...patch } })),
    openRoom: (room, tab = null) => set((s) => ({ ui: { ...s.ui, room, tab } })),
    goFloor: (entityId) => set((s) => ({ ui: { ...s.ui, entityId, room: null, tab: null } })),
  }));
  return { useStore };
});

type Entry = { state: { vg?: { room: Room | null; tab: string | null; depth: number; entityId: string | null } } & Record<string, unknown> | null };

// the browser's history: entries, the current one, Back (its popstate comes after, as in a browser)
class FakeHistory {
  entries: Entry[] = [{ state: { __NA: true } }];
  index = 0;
  pops = new Set<(event: { state: unknown }) => void>();
  get state() { return this.entries[this.index].state; }
  pushState(state: Entry['state']) { this.entries.splice(this.index + 1); this.entries.push({ state }); this.index += 1; }
  replaceState(state: Entry['state']) { this.entries[this.index] = { state }; }
  back() {
    if (this.index === 0) return;
    this.index -= 1;
    const state = this.state;
    setTimeout(() => this.pops.forEach((pop) => pop({ state })), 0);
  }
  shown() { return this.entries.map((e) => (e.state?.vg ? `${e.state.vg.room ?? '-'}${e.state.vg.tab ? `/${e.state.vg.tab}` : ''}` : '?')); }
}

let history: FakeHistory;
let stop: (() => void) | undefined;
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

async function load() {
  vi.resetModules();
  const back = await import('../back');
  const { useStore } = await import('../../store');
  useStore.setState({ ui: { ...useStore.getState().ui, entityId: 'AUD', room: null, tab: null } }); // the mock is kept between tests
  const ui = () => useStore.getState().ui;
  const start = () => { stop = back.startRoomHistory(); };
  return { back, store: useStore.getState(), ui, start };
}

beforeEach(() => {
  history = new FakeHistory();
  (globalThis as unknown as { window: unknown }).window = {
    history,
    addEventListener: (type: string, fn: (event: { state: unknown }) => void) => { if (type === 'popstate') history.pops.add(fn); },
    removeEventListener: (type: string, fn: (event: { state: unknown }) => void) => { if (type === 'popstate') history.pops.delete(fn); },
  };
});
afterEach(() => {
  stop?.();
  stop = undefined;
  delete (globalThis as unknown as { window?: unknown }).window;
});

describe("a detail page's own Back (« Missions », a client's back arrow)", () => {
  it('goes back to the list it was opened from, without adding an entry: the browser\'s Back then leaves the list', async () => {
    const { back, store, ui, start } = await load();
    start();
    store.openRoom('missions');
    store.openRoom('missions', 'mission:p-1');
    expect(history.shown()).toEqual(['-', 'missions', 'missions/mission:p-1']);
    back.leavePage('board');
    await settle();
    expect(ui()).toMatchObject({ room: 'missions', tab: null });
    expect(history.index).toBe(1); // back one entry; the page stays only as Forward
    expect(history.entries).toHaveLength(3);
  });

  it('opened from another room, gives way to its list in its own entry: Back never reopens it', async () => {
    const { back, store, ui, start } = await load();
    start();
    store.openRoom('myday');
    store.openRoom('missions', 'mission:p-1');
    back.leavePage('board');
    await settle();
    expect(ui()).toMatchObject({ room: 'missions', tab: 'board' });
    expect(history.shown()).toEqual(['-', 'myday', 'missions/board']);
    history.back();
    await settle();
    expect(ui()).toMatchObject({ room: 'myday', tab: null });
  });

  it('a client page gives way to the customers, a contract page to the contracts', async () => {
    const { back, store, ui, start } = await load();
    start();
    store.openRoom('overview');
    store.openRoom('clients', 'contract:k-1');
    back.leavePage('contracts');
    await settle();
    expect(ui()).toMatchObject({ room: 'clients', tab: 'contracts' });
    expect(history.entries).toHaveLength(3);
  });
});

describe('a link to a detail page (/projects/<id>, /clients/<id>, a notification)', () => {
  it("on the app's first load, opens over its room's list: Back and Escape lead to the list, not the Overview", async () => {
    const { back, ui, start } = await load();
    back.openLink('missions', 'mission:p-1', { entityId: 'AUD' }); // RoomLink can run before the history starts
    expect(ui()).toMatchObject({ room: 'missions', tab: null });
    start();
    expect(ui()).toMatchObject({ room: 'missions', tab: 'mission:p-1' });
    expect(history.shown()).toEqual(['missions', 'missions/mission:p-1']);
    expect(back.backOneLevel()).toBe(true); // Escape
    await settle();
    expect(ui()).toMatchObject({ room: 'missions', tab: null });
  });

  it("followed inside the app, takes the router's new entry for the list, the page over it", async () => {
    const { back, store, ui, start } = await load();
    start();
    store.openRoom('tasks');
    history.pushState({ __NA: true }); // the router's entry for /vanguard?room=clients&tab=client:c-1
    back.openLink('clients', 'client:c-1', { entityId: 'AUD' });
    expect(history.shown()).toEqual(['-', 'tasks', 'clients', 'clients/client:c-1']);
    back.leavePage('customers');
    await settle();
    expect(ui()).toMatchObject({ room: 'clients', tab: null });
    history.back();
    await settle();
    expect(ui()).toMatchObject({ room: 'tasks', tab: null });
  });

  it('opens a plain tab, or a closed room, alone in place', async () => {
    const { back, store, start, ui } = await load();
    start();
    store.openRoom('tasks');
    history.pushState({ __NA: true });
    back.openLink('clients', 'customers');
    expect(history.shown()).toEqual(['-', 'tasks', 'clients/customers']);
    history.pushState({ __NA: true });
    back.openLink('archives', 'doc:x:y', { list: false });
    expect(history.shown()).toEqual(['-', 'tasks', 'clients/customers', 'archives/doc:x:y']);
    expect(ui()).toMatchObject({ room: 'archives', tab: 'doc:x:y' });
  });
});

describe('a tab picked over a detail page is the room\'s (MissionsPanel, ClientsPanel)', () => {
  it('so opening the same mission again is a change: it opens, and Escape on the list then closes the room', async () => {
    const { back, store, ui, start } = await load();
    start();
    store.openRoom('missions', 'mission:p-1');
    store.setUi({ tab: 'week' }); // the header's "Semaine", picked on the mission's page
    expect(back.backOneLevel()).toBe(false); // a list: Escape closes the room instead of going back
    store.openRoom('missions', 'mission:p-1');
    expect(ui()).toMatchObject({ room: 'missions', tab: 'mission:p-1' });
    expect(history.shown()).toEqual(['-', 'missions/mission:p-1', 'missions/week', 'missions/mission:p-1']);
  });
});
