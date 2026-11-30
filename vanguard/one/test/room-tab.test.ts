import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Room } from '../../i18n';

// one/room-tab.ts (and one/tabs.ts) with the store stood in for: a room's tab written into the store (ui.tab, findings 6, 32, 39, 76) and the
// tab a room says it shows, for the header's "?" (2026-11-30)
vi.mock('../../store', async () => {
  const { create } = await import('zustand');
  type Ui = { room: Room | null; tab: string | null };
  const useStore = create<{ ui: Ui; writes: number; setUi: (patch: Partial<Ui>) => void }>((set) => ({
    ui: { room: 'bank', tab: null },
    writes: 0,
    setUi: (patch) => set((s) => ({ ui: { ...s.ui, ...patch }, writes: s.writes + 1 })),
  }));
  return { useStore };
});

const { useStore } = await import('../../store');
const { rememberTab, showTab, shownTab } = await import('../room-tab');
const { knownTab } = await import('../tabs');
const store = useStore as unknown as { getState: () => { ui: { room: Room | null; tab: string | null }; writes: number }; setState: (s: object) => void };

afterEach(() => { store.setState({ ui: { room: 'bank', tab: null }, writes: 0 }); showTab(null); });

describe("a room's tab (one/tabs.ts, one/room-tab.ts)", () => {
  it('keeps the tabs the room has, its detail pages, and nothing else', () => {
    const tabs = ['finance', 'activity', 'archive'] as const;
    expect(knownTab('activity', tabs)).toBe('activity');
    expect(knownTab('foo', tabs)).toBeNull();
    expect(knownTab(null, tabs)).toBeNull();
    expect(knownTab('mission:p1', ['board'], /^mission:[^:]+$/)).toBe('mission:p1');
  });

  it('writes the tab picked into the store, once', () => {
    rememberTab('loans');
    expect(store.getState().ui).toEqual({ room: 'bank', tab: 'loans' });
    rememberTab('loans');
    expect(store.getState().writes).toBe(1); // the same tab again changes nothing (no history entry rewritten)
    rememberTab('recon');
    expect(store.getState().ui.tab).toBe('recon');
    expect(store.getState().writes).toBe(2);
  });

  it('remembers the tab a room shows until it takes it back', () => {
    expect(shownTab()).toBeNull();
    showTab({ room: 'accounting', tab: 'coa' });
    expect(shownTab()).toEqual({ room: 'accounting', tab: 'coa' });
    showTab({ room: 'tasks', tab: 'ticket:t1' });
    expect(shownTab()).toEqual({ room: 'tasks', tab: 'ticket:t1' });
    showTab(null);
    expect(shownTab()).toBeNull();
  });
});
