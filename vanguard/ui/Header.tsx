import { useEffect, useMemo, useRef, useState } from 'react';
import { inMode, useStore } from '../store';
import type { Room } from '../i18n';
import emblemImage from '../assets/emblem.png'; // [bumex-one] Next imports images as objects
import { useBumexOneSearch } from '../one/search'; // [bumex-one] one search for everything
const emblem = emblemImage.src;
import { Select } from './Select';
import { Icon } from './common';
import { useScreen } from '../one/screen'; // [mobile]
import { backOneLevel, goBack, useCanGoBack } from '../one/back'; // [mobile] [bumex-one] backOneLevel: Escape (2026-11-29)
import { modalOpen } from '../one/modal';
import { NO_FISCAL_YEAR, fiscalYearChoices } from '../one/fiscal-years'; // [bumex-one] // [bumex-one] a dialog's keys are its own (2026-11-20)
import { setThemePref, useTheme } from '@/lib/theme'; // [bumex-one] light or dark (2026-11-19)
import { useSay } from '../one/say';
// [bumex-one] bilingual: every text follows the person's language, say('français', 'English') (vanguard/one/say.ts, 2026-11-21)

export function Header() {
  const { ui, state, t, setUi, goHome, goFloor, openRoom, setLang, openArchive } = useStore();
  const say = useSay();
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  // [mobile] a phone's header: Back or the emblem, the screen's title, a search that opens over everything
  const { phone } = useScreen();
  const canBack = useCanGoBack();
  const [searching, setSearching] = useState(false);
  const searchOpen = phone && searching;
  const entity = state.entities.find((e) => e.id === ui.entityId);
  const fys = useMemo(() => fiscalYearChoices(state.fiscalYears.map((f) => f.label), ui.fiscalYearLabel), [state.fiscalYears, ui.fiscalYearLabel]); // [bumex-one] never blank (one/fiscal-years.ts)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen()) return; // [bumex-one] under a dialog, the page hears no key: Escape closes the dialog, not the room
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        if (document.activeElement === inputRef.current) {
          setQ('');
          inputRef.current?.blur();
          return;
        }
        const s = useStore.getState();
        if (s.ui.flyout) { s.setUi({ flyout: null }); return; }
        // [bumex-one] typing in a field: Escape is the field's (it closes its list, cancels its edit), never the page's
        const el = document.activeElement;
        if (el instanceof HTMLElement && (el.isContentEditable || el.matches('textarea, select, input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="file"])'))) return;
        // [bumex-one] an open ticket or detail page (a tab with ":"): back one level, the room stays (one/back.ts, 2026-11-29)
        if (backOneLevel()) return;
        if (s.ui.room) s.openRoom(null); // [bumex-one] the pages only: Escape closes the open page (the 3D steps retired, 2026-11-28)
      }
      // ("F" switched Flat/3D: removed on 2026-11-02, it fired while typing in the rich-text editors; the header's buttons do it)
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { label: string; sub: string; go: () => void }[] = [];
    const enter = (entityId: string, room: Room, tab?: string) => { goFloor(entityId); openRoom(room, tab ?? null); };
    const mode = (entityId: string) => inMode(state, entityId); // [bumex-one] the test floor only in test mode, and alone then (0013)
    for (const c of state.customers) if (mode(c.entityId) && (c.name.toLowerCase().includes(s) || c.code.toLowerCase().includes(s))) out.push({ label: c.name, sub: `${say('Client', 'Customer')} · ${state.entities.find((e) => e.id === c.entityId)?.name}`, go: () => enter(c.entityId, 'clients', 'customers') });
    for (const i of state.salesInvoices) if (mode(i.entityId) && i.number?.toLowerCase().includes(s)) out.push({ label: i.number!, sub: `${say('Facture', 'Invoice')} · ${state.customers.find((c) => c.id === i.customerId)?.name}`, go: () => enter(i.entityId, 'clients', 'invoices') });
    for (const a of state.accounts) if (mode(a.entityId) && (a.code.startsWith(s) || a.nameFr.toLowerCase().includes(s)) && a.entityId === (ui.entityId ?? a.entityId)) out.push({ label: `${a.code} ${a.nameFr}`, sub: `${say('Compte', 'Account')} · ${state.entities.find((e) => e.id === a.entityId)?.name}`, go: () => enter(a.entityId, 'accounting', 'gl') });
    for (const e of state.engagements) if (mode(e.entityId) && (e.name.toLowerCase().includes(s) || e.code.toLowerCase().includes(s))) out.push({ label: e.name, sub: `${say('Mission', 'Engagement')} · ${e.code}${e.status === 'completed' ? say(' · terminée', ' · completed') : ''}`, go: () => { setUi({ focusEngagementId: e.id }); enter(e.entityId, 'missions'); } });
    for (const a of state.archives) { const eng = state.engagements.find((e) => e.id === a.engagementId); if (mode(a.entityId) && (a.reference.toLowerCase().includes(s) || a.label.toLowerCase().includes(s))) out.push({ label: `${a.reference} · ${eng?.name ?? ''}`, sub: `Archive · ${a.bay}·${a.shelf}·${a.slot}`, go: () => { goFloor(a.entityId); openArchive(a.id); } }); }
    for (const tk of state.tasks) { const key = (tk as { ticket?: { key?: string } }).ticket?.key ?? ''; /* [bumex-one] a ticket's key too (AUD-142) */ if (mode(tk.entityId) && (tk.title.toLowerCase().includes(s) || key.toLowerCase().startsWith(s))) out.push({ label: key ? `${key} · ${tk.title}` : tk.title, sub: `${say('Tâche', 'Task')} · ${tk.assignee} · ${tk.dueDate}`, go: () => { setUi({ focusTaskId: tk.id }); enter(tk.entityId, 'tasks', 'all'); } }); }
    return out.slice(0, 12);
  }, [q, state, ui.entityId, goFloor, openRoom, setUi, openArchive, say]);
  const oneResults = useBumexOneSearch(q); // [bumex-one] BUMEX One's records after Vanguard's
  const allResults = [...results, ...oneResults];

  const roomLabel = (r: Room) => (t(`room_${r}`) === `room_${r}` ? t(`nav_${r}`) : t(`room_${r}`));
  return (
    <header className={`header ${searchOpen ? 'search-open' : ''}`}>
      {phone && canBack && <button className="h-back" onClick={goBack} aria-label={ui.lang === 'fr' ? 'Retour' : 'Back'}><Icon name="back" size={20} /></button>}
      {phone && <span className="h-title">{roomLabel(ui.room ?? 'myday')}</span>}
      {phone && <button className="h-search" onClick={() => { setSearching(true); setTimeout(() => inputRef.current?.focus(), 0); }} aria-label={t('search_ph')}><Icon name="search" size={20} /></button>}
      {/* [bumex-one] Fluent's title bar (2026-11-19): the button that folds the navigation, the app's name, where one is */}
      {!phone && (
        <button className="h-menu" onClick={() => setUi({ sidebarOpen: !ui.sidebarOpen })} aria-label={ui.sidebarOpen ? t('collapse') : t('expand')} aria-expanded={ui.sidebarOpen} title={ui.sidebarOpen ? t('collapse') : t('expand')}>
          <Icon name="menu" size={20} />
        </button>
      )}
      <div className="brand" onClick={goHome} style={{ cursor: 'pointer' }} title={t('nav_overview')}>
        <img src={emblem} alt="" />
        <span><b>BUMEX</b> <span>Vanguard</span></span>
      </div>
      <nav className="crumbs" aria-label={say("Fil d'Ariane", 'Breadcrumb')}>
        {entity && <span className="cur">{entity.name}</span>}
      </nav>
      <div className="search">
        <label htmlFor="search" style={{ position: 'absolute', left: -9999 }}>{say('Rechercher', 'Search')}</label>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.3-4.3" /></svg>
        <input id="search" ref={inputRef} type="search" placeholder={t('search_ph')} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        {allResults.length > 0 && (
          <div className="search-results">
            {allResults.map((r, i) => (
              <button key={i} onClick={() => { r.go(); setQ(''); setSearching(false); }}>
                <span>{r.label}</span>
                <span className="muted small">{r.sub}</span>
              </button>
            ))}
          </div>
        )}
        {searchOpen && <button className="h-cancel" onClick={() => { setQ(''); setSearching(false); }}>{ui.lang === 'fr' ? 'Annuler' : 'Cancel'}</button>}
      </div>
      <div className="hright">
        <Select className="dark" aria-label={t('fiscal_year')} value={fys.length ? ui.fiscalYearLabel : ''} disabled={!fys.length} onChange={(e) => setUi({ fiscalYearLabel: e.target.value })}>
          {fys.length ? fys.map((f) => (
            <option key={f} value={f}>
              {t('fiscal_year')} {f}
            </option>
          )) : <option value="">{ui.lang === 'en' ? NO_FISCAL_YEAR[1] : NO_FISCAL_YEAR[0]}</option>}
        </Select>
        <button className="btn dark" onClick={() => setLang(ui.lang === 'fr' ? 'en' : 'fr')} aria-label={say('Langue', 'Language')}>
          {t('lang')}
        </button>
        <ThemeButton fr={ui.lang === 'fr'} />
        {/* [bumex-one] the person's chip is the account menu now (components/layout/account-menu.tsx) */}
        {/* [bumex-one] room for BUMEX One's controls (refresh, notifications, theme, account: vanguard-shell.tsx) */}
        <span aria-hidden="true" style={{ flex: 'none', width: 'var(--bumex-tools, 132px)' }} />
      </div>
    </header>
  );
}

// [bumex-one] Light or dark, one click from the title bar (the system's choice: Settings › Display, or the account menu)
function ThemeButton({ fr }: { fr: boolean }) {
  const theme = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = next === 'dark' ? (fr ? 'Thème sombre' : 'Dark theme') : (fr ? 'Thème clair' : 'Light theme');
  return (
    <button className="btn dark h-theme" onClick={() => setThemePref(next)} aria-label={label} title={label}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  );
}
