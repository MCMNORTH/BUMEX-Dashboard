import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// vanguard/store.ts apply(): the success is said once the server has accepted the change, never before (2026-11-29, the
// documentation's findings: a refusal only the server makes showed "saved" first, then the error)

const { answers } = vi.hoisted(() => ({ answers: [] as ((result: unknown) => void)[] }));

vi.mock('@bumex/domain', async () => await import('@/lib/erp/vanguard/domain'));
vi.mock('@/lib/erp/vanguard/actions', () => ({
  runVanguardChangeAction: vi.fn(() => new Promise((resolve) => answers.push(resolve))),
  reloadVanguardAction: vi.fn(async () => null),
  syncVanguardAction: vi.fn(async () => null),
}));

type Store = typeof import('../../store').useStore;
type Domain = typeof import('@/lib/erp/vanguard/domain');
let useStore: Store;
let domain: Domain;
let entityId: string;
const said: { kind: string; text: string }[] = [];

beforeAll(async () => {
  (globalThis as unknown as { window: unknown }).window = { setTimeout, clearTimeout, matchMedia: () => ({ matches: false }) };
  ({ useStore } = await import('../../store'));
  domain = await import('@/lib/erp/vanguard/domain');
  const state = domain.buildDemo('2026-11-29');
  entityId = domain.entityByCode(state, 'AUD').id;
  useStore.getState().hydrate({ state, chainBreaks: [], loadedAt: 1, version: 1, marks: { audit: 0, seq: 0 } });
  useStore.subscribe((s, prev) => { if (s.ui.toast && s.ui.toast !== prev.ui.toast) said.push({ kind: s.ui.toast.kind, text: s.ui.toast.text }); });
});
beforeEach(() => {
  said.length = 0;
  answers.length = 0;
});

let n = 0;
const newCustomer = (s: Parameters<Domain['addCustomer']>[0]) => domain.addCustomer(s, { entityId, name: `Client ${++n}`, regime: 'standard', country: 'MR', defaultCurrency: 'MRU', paymentTermsDays: 30 });

describe('a change made on screen (store.apply)', () => {
  it('is on screen at once, and says it is saved only when the server has accepted it', async () => {
    const before = useStore.getState().state.customers.length;
    expect(useStore.getState().apply(newCustomer, 'Compte client ouvert')).toBe(true); // a form closes on this
    expect(useStore.getState().state.customers).toHaveLength(before + 1);
    expect(said).toEqual([]);
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    answers[0]({ ok: true });
    await vi.waitFor(() => expect(said).toEqual([{ kind: 'ok', text: 'Compte client ouvert' }]));
  });

  it("refused by the server, says only why: no success first", async () => {
    useStore.getState().apply(newCustomer, 'Compte client ouvert');
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    answers[0]({ ok: false, error: "Ce module n'est pas ouvert à votre accès sur cette entité." });
    await vi.waitFor(() => expect(said).toHaveLength(1));
    expect(said).toEqual([{ kind: 'error', text: "Ce module n'est pas ouvert à votre accès sur cette entité." }]);
  });

  it('refused by the engine, says why at once and returns false', () => {
    const ok = useStore.getState().apply(() => { throw new domain.DomainError('x', 'Refus du moteur'); }, 'Jamais dit');
    expect(ok).toBe(false);
    expect(said).toEqual([{ kind: 'error', text: 'Refus du moteur' }]);
  });

  it('says a message made of what the engine returned, of its own kind, once accepted', async () => {
    let code = '';
    useStore.getState().apply((s) => { const [s1, c] = newCustomer(s); code = c.code; return s1; }, () => ({ kind: 'info', text: `Demande envoyée · ${code}` }));
    expect(said).toEqual([]);
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    answers[0]({ ok: true });
    await vi.waitFor(() => expect(said).toEqual([{ kind: 'info', text: `Demande envoyée · ${code}` }]));
    expect(code).not.toBe('');
  });

  it('changing nothing sends nothing and says so at once', () => {
    expect(useStore.getState().apply((s) => s, 'Rien à enregistrer')).toBe(true);
    expect(said).toEqual([{ kind: 'ok', text: 'Rien à enregistrer' }]);
    expect(answers).toEqual([]);
  });
});
