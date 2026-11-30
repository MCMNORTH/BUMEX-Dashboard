import { create } from 'zustand';
import { DomainError, canSee, setChainBreaks, type State, type Id } from '@bumex/domain';
import type { Lang, Room } from './i18n';
import { makeT } from './i18n';
import { isPhoneOrTablet } from './one/screen'; // [mobile]
import { englishMessage } from './one/engine-messages'; // [bumex-one] the engine's refusals in the person's language (2026-11-21)
// [bumex-one] The state is the ERP database's: the page brings it (hydrate), each change is recorded and sent to the
// server, which replays it and answers with the database's state (lib/erp/vanguard). Nothing is kept in the browser.
import { reloadVanguardAction, runVanguardChangeAction, syncVanguardAction } from '@/lib/erp/vanguard/actions';
import type { VanguardMarks } from '@/lib/erp/vanguard/load';
import type { VanguardSync } from '@/lib/erp/vanguard/run';
import { mergeWork } from '@/lib/erp/vanguard/work-merge';
import { record, type VanguardChange } from '@/lib/erp/vanguard/record';
import type { VanguardData, VanguardResult } from '@/lib/erp/vanguard/run';


export interface Toast {
  kind: 'ok' | 'error' | 'info';
  text: string;
  at: number;
}

// [bumex-one] What apply() says once the server has accepted the change (2026-11-29): a text (a success), or a function run
// after the engine, for a message made of what it returned (a number, a reference), maybe of another kind.
export type OkMessage = string | (() => string | { kind: Toast['kind']; text: string } | null | undefined);

// [bumex-one] The pages only since 2026-11-28: the 3D building (its views, camera, quality, command bar and shelf mode)
// was retired, kept under the git tag vault/3d-building.
interface UI {
  entityId: Id | null;
  room: Room | null; // the page that is open (none: the floor's overview)
  tab: string | null; // initial tab requested for that page
  focusEngagementId: Id | null;
  focusTaskId: Id | null;
  archiveId: Id | null; // selected box on the rack
  lang: Lang;
  toast: Toast | null;
  fiscalYearLabel: string;
  search: string;
  sidebarOpen: boolean;
  flyout: 'floors' | null; // the sidebar's floor picker
  deletion: { table: string; rowId: Id; label: string; entityId?: Id } | null; // the confirmation dialog
  switching: 'test' | 'normal' | null; // [bumex-one] entering or leaving the test floor: the state is read again (0013)
}

interface Store {
  state: State;
  loadedAt: number; // [bumex-one] when the server read the state shown
  version: number; // [bumex-one] the database's version of that state (refreshIfChanged)
  marks: VanguardMarks; // [bumex-one] where the database stood when that state was read (sync)
  ui: UI;
  t: (k: string) => string;
  apply: (fn: (s: State) => State | [State, unknown], okMessage?: OkMessage) => boolean; // [bumex-one] okMessage once the server accepts
  hydrate: (data: VanguardData) => void; // [bumex-one]
  refreshIfChanged: () => void; // [bumex-one] reads the database again when someone else changed it
  hydrateWork: (data: Extract<VanguardSync, { kind: 'work' }>) => void; // [bumex-one] the tickets, missions and history alone (sync)
  patchTask: (id: Id, change: (task: State['tasks'][number]) => State['tasks'][number]) => () => void; // [bumex-one] a ticket changed on screen before the server answers; returns the undo
  setUi: (patch: Partial<UI>) => void;
  goTower: () => void; // [bumex-one] the floor's overview: the open page closed (the tower's name kept for the callers)
  goHome: () => void; // [bumex-one] the logo: the person's default floor (0015)
  goFloor: (entityId: Id) => void;
  openRoom: (room: Room | null, tab?: string | null) => void;
  openArchive: (archiveId: Id | null) => void;
  setLang: (lang: Lang) => void;
  signIn: (userId: Id) => void;
  askDeletion: (d: { table: string; rowId: Id; label: string; entityId?: Id } | null) => void;
  reset: () => void;
  toast: (kind: Toast['kind'], text: string) => void;
}

const PREFS_KEY = 'bumex-vanguard-prefs';

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// [bumex-one] NAV: the navigation is Fluent's drawer since 2026-11-19, open with its labels on a PC; a choice saved before
// (the slim rail, folded by default) is not kept, the person's next one is
const NAV = 2;

function loadPrefs(): { sidebarOpen: boolean } {
  const def = { sidebarOpen: typeof window !== 'undefined' && !isPhoneOrTablet() };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<typeof def> & { nav?: number };
    return { sidebarOpen: p.nav === NAV ? !!p.sidebarOpen : def.sidebarOpen };
  } catch {
    return def;
  }
}

function savePrefs(ui: UI) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ sidebarOpen: ui.sidebarOpen, nav: NAV }));
  } catch {
    /* ignore */
  }
}

// [bumex-one] Until hydrate(): VanguardApp hydrates the store before anything renders.
const EMPTY: State = {
  group: { id: '', name: '', presentationCurrency: 'MRU' },
  session: { userId: '', actorId: '', actorName: '', role: 'intern', entityIds: [], modules: [] },
  today: todayISO(),
  entities: [], fxRates: [], fiscalYears: [], periods: [], accounts: [], journals: [], mappings: [], taxCodes: [], taxRules: [], entries: [],
  chains: {}, counters: {}, customers: [], salesInvoices: [], creditNotes: [], customerPayments: [], allocations: [], suppliers: [],
  supplierInvoices: [], supplierPayments: [], loans: [], loanPayments: [], bankAccounts: [], bankTransactions: [], bankRules: [], engagements: [],
  assignments: [], assetCategories: [], assets: [], depreciationRuns: [], assetDisposals: [], employees: [], payrollRules: [], payrollRuns: [], users: [],
  deletionRequests: [], tasks: [], archives: [], auditLog: [], seq: 0,
};
// BUMEX One's language (it keeps the two apps on the same one: components/vanguard/vanguard-app.tsx)
const initialLang: Lang = typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'fr';
const prefs = loadPrefs();

// The floor shown first: [bumex-one] the person's default entity (0015: their choice, else their home) when they see
// it, else BUMEX Audit when they see it, else the first floor they see. In test mode (0013) the test floor; otherwise
// never the test floor.
function defaultEntity(state: State) {
  if (state.session.testMode) {
    const test = state.entities.find((e) => e.isTest);
    if (test) return test;
  }
  const real = state.entities.filter((e) => !e.isTest);
  const mine = state.session.defaultEntityId;
  return real.find((e) => e.id === mine && canSee(state, e.id)) ?? real.find((e) => e.code === 'AUD' && canSee(state, e.id)) ?? real.find((e) => canSee(state, e.id)) ?? real[0] ?? state.entities[0];
}
/** [bumex-one] The person's default floor (0015), outside test mode: where the logo leads. */
export function homeEntityId(state: State) {
  const real = state.entities.filter((e) => !e.isTest);
  const mine = state.session.defaultEntityId;
  return (real.find((e) => e.id === mine && canSee(state, e.id)) ?? real.find((e) => e.code === 'AUD' && canSee(state, e.id)) ?? real.find((e) => canSee(state, e.id)))?.id ?? null;
}

// [bumex-one] The test floor is a mode of the whole session (0013): the server reads only test data while the person is
// on it, and none otherwise. The browser asks for it with a cookie (lib/erp/db.ts FLOOR_MODE_COOKIE); the database
// grants it only to whoever has the floor.
const FLOOR_MODE_COOKIE = 'bumex-floor-mode';
function askTestMode(on: boolean) {
  document.cookie = on ? `${FLOOR_MODE_COOKIE}=test; path=/; SameSite=Lax` : `${FLOOR_MODE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}
function testModeAsked() {
  return typeof document !== 'undefined' && document.cookie.split('; ').includes(`${FLOOR_MODE_COOKIE}=test`);
}
export function isTestEntity(state: State, entityId: Id | null | undefined) {
  return Boolean(entityId && state.entities.find((e) => e.id === entityId)?.isTest);
}
// The entities a screen spanning every floor may show: the test floor in test mode, the real floors otherwise.
export function inMode(state: State, entityId: Id | null | undefined) {
  return isTestEntity(state, entityId) === (state.session.testMode === true);
}

// [bumex-one] Changes reach the server one after the other. Its answer replaces the screen's state once no other
// change is on its way (a later one was made on top of this one and is replayed on the database's state as well).
let pending = 0;
let checking = false;
let queue: Promise<void> = Promise.resolve();
// [bumex-one] ok: what to say once the server has accepted the change (2026-11-29), never before: a refusal says only why
function send(change: VanguardChange, ok?: { kind: Toast['kind']; text: string } | null) {
  pending++;
  queue = queue.then(async () => {
    const lang = useStore.getState().ui.lang;
    const result: VanguardResult = await runVanguardChangeAction(change).catch(() => ({
      ok: false as const,
      error: lang === 'fr' ? 'Serveur injoignable : la modification n\'est pas enregistrée.' : 'Server unreachable: the change was not saved.',
    }));
    pending--;
    if (!result.ok) useStore.getState().toast('error', useStore.getState().ui.lang === 'en' ? englishMessage(result.error) : result.error); // [bumex-one] the server's refusal, in English when the person reads English
    else if (ok) useStore.getState().toast(ok.kind, ok.text); // [bumex-one] saved: now it says so
    if (pending > 0) return;
    if (result.state) {
      useStore.getState().hydrate(result as VanguardData);
      emitChanged(['erp']); // [bumex-one] the books moved: the screens that read them read again (one/cache.ts)
    } else if (!result.ok) await reload();
  });
}
async function reload() {
  const result = await reloadVanguardAction().catch(() => null);
  if (result?.state) useStore.getState().hydrate(result as VanguardData);
  return Boolean(result?.state);
}

// [bumex-one] What changed since the screen's marks, read in one call (asked on 2026-11-22: after a ticket's change the
// whole state, the books included, was read again; lib/erp/vanguard/run.ts syncVanguard): nothing, the tickets alone,
// or the whole state when something else moved. After the person's own change and every 30 seconds
// (components/vanguard/vanguard-app.tsx). One at a time: asked while one runs, one more follows it (the change just made
// may be newer than the marks the running one sent). The tables that moved go to the screens' caches (one/cache.ts).
const changeListeners = new Set<(tables: string[], since: number) => void>();
/** Called after each sync with the audited tables that moved (task, time_entry, customer…; "person" for the people, "erp" for a state read whole), [] for none. */
export function onDataChanged(listener: (tables: string[], since: number) => void) {
  changeListeners.add(listener);
  return () => { changeListeners.delete(listener); };
}
// since: when what moved was read (a screen read after it has it); [] too: the state was found current
const emitChanged = (tables: string[], since = Date.now()) => changeListeners.forEach((l) => l(tables, since));

async function runSync(): Promise<boolean> {
  const asked = Date.now();
  const result = await syncVanguardAction(useStore.getState().marks).catch(() => null);
  if (!result) return false;
  const store = useStore.getState();
  if (result.kind === 'full') { if (pending === 0) store.hydrate(result); } // a change on its way brings the state back
  else if (result.kind === 'work') store.hydrateWork(result);
  emitChanged(result.kind === 'full' ? [...result.changed, 'erp'] : result.changed, asked);
  return true;
}
let syncing: Promise<boolean> | null = null;
let syncNext: Promise<boolean> | null = null;
/** Reads what changed since the screen's state (the tickets alone when only they moved); true once answered. */
export function sync(): Promise<boolean> {
  if (!syncing) {
    syncing = runSync().finally(() => { syncing = null; });
    return syncing;
  }
  if (!syncNext) syncNext = syncing.then(() => { syncNext = null; return sync(); });
  return syncNext;
}

export const MODULE_ONLY: Room[] = ['tasks', 'archives', 'reports', 'settings', 'penthouse', 'myday', 'mywork', 'time', 'inbox', 'overview', 'docs']; // [bumex-one] myday, time, inbox, overview, docs

export const useStore = create<Store>((set, get) => ({
  state: EMPTY,
  loadedAt: 0,
  version: 0,
  marks: { audit: 0, seq: 0 },
  ui: {
    entityId: null,
    room: null,
    tab: null,
    focusEngagementId: null,
    focusTaskId: null,
    archiveId: null,
    lang: initialLang,
    toast: null,
    fiscalYearLabel: String(new Date().getFullYear()),
    search: '',
    sidebarOpen: prefs.sidebarOpen,
    flyout: null,
    deletion: null,
    switching: null,
  },
  t: makeT(initialLang),
  apply: (fn, okMessage) => {
    try {
      const { result: r, change } = record(get().state, fn); // [bumex-one] the engine calls, for the server
      const next = Array.isArray(r) ? r[0] : r;
      // [bumex-one] the message once the server accepts the change (not before: a refusal showed success first, 2026-11-29);
      // at once when nothing was changed (nothing to send)
      const said = typeof okMessage === 'function' ? okMessage() : okMessage;
      const ok = typeof said === 'string' ? { kind: 'ok' as const, text: said } : said ?? null;
      set({ state: next });
      if (change) send(change, ok);
      else if (ok) get().toast(ok.kind, ok.text);
      return true;
    } catch (e) {
      const msg = e instanceof DomainError ? e.message : e instanceof Error ? e.message : String(e);
      get().toast('error', get().ui.lang === 'en' ? englishMessage(msg) : msg); // [bumex-one] the engine words it in French (one/engine-messages.ts)
      return false;
    }
  },
  // [bumex-one] The database's state, unless the store already shows a newer one. The floor stays when the person
  // still sees it; the fiscal year is chosen on the first state. The building in 3D is the person's option (0010):
  // the first state opens on it when they have it, and its loss goes back to the flat pages.
  hydrate: (data) => {
    if (data.loadedAt <= get().loadedAt) return;
    // [bumex-one] while the mode switches, an answer read in the other mode is dropped
    const asked = get().ui.switching;
    if (asked && (asked === 'test') !== (data.state.session.testMode === true)) return;
    setChainBreaks(data.chainBreaks);
    const state = data.state;
    const { ui, loadedAt } = get();
    // [bumex-one] the floor stays only in its mode (0013); a test mode asked for and not granted is forgotten
    const keep = ui.entityId && state.entities.some((e) => e.id === ui.entityId) && canSee(state, ui.entityId) && inMode(state, ui.entityId);
    if (!state.session.testMode && testModeAsked()) askTestMode(false);
    const entity = keep ? state.entities.find((e) => e.id === ui.entityId) : defaultEntity(state);
    const fiscalYearLabel = loadedAt ? ui.fiscalYearLabel : state.fiscalYears.find((f) => f.entityId === entity?.id && state.today >= f.start && state.today <= f.end)?.label ?? ui.fiscalYearLabel;
    set({ state, loadedAt: data.loadedAt, version: data.version, marks: data.marks ?? get().marks, ui: { ...ui, entityId: entity?.id ?? null, fiscalYearLabel, switching: null } });
  },
  refreshIfChanged: () => {
    if (pending > 0 || checking) return;
    checking = true;
    void sync().finally(() => (checking = false));
  },
  hydrateWork: (data) => {
    if (data.loadedAt <= get().loadedAt) return;
    const { state } = get();
    // the change's tickets, missions and history put in; a change of the books on its way brings the whole state back,
    // the tickets alone meanwhile
    set({ state: mergeWork(state, data, pending === 0), loadedAt: data.loadedAt, version: data.version, marks: data.marks });
  },
  patchTask: (id, change) => {
    const before = get().state.tasks.find((t) => t.id === id);
    if (!before) return () => undefined;
    const swap = (to: State['tasks'][number]) => set((s) => ({ state: { ...s.state, tasks: s.state.tasks.map((t) => (t.id === id ? to : t)) } }));
    swap(change(before));
    return () => swap(before);
  },
  setUi: (patch) => {
    set((s) => ({ ui: { ...s.ui, ...patch } }));
    if ('sidebarOpen' in patch) savePrefs(get().ui);
  },
  goTower: () => set((s) => ({ ui: { ...s.ui, room: null, tab: null, archiveId: null } })),
  goHome: () => {
    const home = homeEntityId(get().state);
    if (home && home !== get().ui.entityId) get().goFloor(home);
    get().goTower();
  },
  goFloor: (entityId) => set((s) => ({ ui: { ...s.ui, entityId, room: null, tab: null, archiveId: null } })),
  // [bumex-one] the holding's page is the holding floor's: opening it from anywhere (the docs' « Ouvrir », a card) switches the rail there too
  openRoom: (room, tab = null) => set((s) => ({ ui: { ...s.ui, room, tab, entityId: room === 'penthouse' ? s.state.entities.find((e) => e.isHolding)?.id ?? s.ui.entityId : s.ui.entityId, focusTaskId: room === 'tasks' ? s.ui.focusTaskId : null, focusEngagementId: room === 'missions' ? s.ui.focusEngagementId : null } })),
  openArchive: (archiveId) => set((s) => ({ ui: { ...s.ui, archiveId, room: archiveId || s.ui.room === 'archives' ? 'archives' : s.ui.room } })),
  setLang: (lang) => {
    set((s) => ({ ui: { ...s.ui, lang }, t: makeT(lang) }));
  },
  // [bumex-one] The person is the one signed in to BUMEX One, with their ERP access.
  signIn: () => {
    get().toast('info', get().ui.lang === 'fr' ? 'Votre compte et vos accès ERP viennent de BUMEX One.' : 'Your account and ERP access come from BUMEX One.');
  },
  askDeletion: (d) => set((s) => ({ ui: { ...s.ui, deletion: d } })),
  // [bumex-one] Reads the database again.
  reset: () => {
    void reload().then((ok) => get().toast(ok ? 'ok' : 'error', get().ui.lang === 'fr' ? (ok ? 'Données rechargées' : 'Serveur injoignable') : ok ? 'Data reloaded' : 'Server unreachable'));
  },
  toast: (kind, text) => {
    set((s) => ({ ui: { ...s.ui, toast: { kind, text, at: Date.now() } } }));
    window.setTimeout(() => {
      const cur = get().ui.toast;
      if (cur && Date.now() - cur.at >= 3900) set((s) => ({ ui: { ...s.ui, toast: null } }));
    }, 4000);
  },
}));

export function useT() {
  return useStore((s) => s.t);
}

// [bumex-one] Entering or leaving the test floor, from wherever the floor is chosen (the rail, the tower, the search…),
// switches the session's mode (0013): the state is read again in the new mode, under an overlay (App.tsx), so no
// screen ever shows the other mode's data. If the server does not grant it, the person stays where they were.
if (typeof window !== 'undefined') {
  useStore.subscribe((s, prev) => {
    const entityId = s.ui.entityId;
    if (!s.loadedAt || !entityId || entityId === prev.ui.entityId || s.ui.switching) return;
    const test = isTestEntity(s.state, entityId);
    if (test === (s.state.session.testMode === true)) return;
    askTestMode(test);
    s.setUi({ switching: test ? 'test' : 'normal' });
    void reload().then(() => {
      const now = useStore.getState();
      if (!now.ui.switching) return;
      askTestMode(!test);
      now.setUi({ switching: null, entityId: prev.ui.entityId });
      now.toast('error', now.ui.lang === 'fr' ? "Impossible de changer d'entité : serveur injoignable." : 'Could not change entity: server unreachable.');
    });
  });
}
