import { useMemo } from 'react';
import { allFloors, floorSignals, canOpenRoom, taskStats, archiveQueue } from '@bumex/domain';
import { useStore } from '../store';
import type { Room } from '../i18n';
import { Icon } from './common';
import { MyDayButton } from '../one/MyDay'; // [bumex-one]
import { useScreen } from '../one/screen'; // [mobile]
import { useSay } from '../one/say';
import { FloorLamps } from '../one/FloorLamps'; // [bumex-one] the lamps say what they are
import { canOpenMyWork, useOneRole } from '../one/one-role'; // [bumex-one] My work is not a shareholder's (2026-11-29)
// [bumex-one] bilingual: every text follows the person's language, say('français', 'English') (vanguard/one/say.ts, 2026-11-21)

// The left rail: slim by default, expandable for labels. It routes to the existing modules and the new ones; the
// 3D camera follows (a module opened from here focuses its room first) and the flat mode shows the same page.

export interface Item { id: string; icon: string; label: string; badge?: number; room?: Room; off?: boolean; kbd?: string }

// [mobile] what the rail shows and how an item opens, shared with the phone's bottom bar and its "Plus" sheet
// (one/PhoneNav.tsx)
export function useNavItems() {
  const { state, ui, t, openRoom } = useStore();
  const floors = useMemo(() => allFloors(state), [state]);
  const entityId = ui.entityId ?? state.entities.find((e) => e.code === 'AUD')!.id;
  const entity = state.entities.find((e) => e.id === entityId)!;
  const f = useMemo(() => floorSignals(state, entityId), [state, entityId]);
  const ts = useMemo(() => taskStats(state, entityId), [state, entityId]);
  const toArchive = archiveQueue(state, entityId).length;
  const allowed = (r: string) => canOpenRoom(state, entityId, r);
  const atOverview = ui.room === 'overview' || !ui.room; // [bumex-one] the floor's overview (the pages only since 2026-11-28)
  const myWork = canOpenMyWork(useOneRole()); // [bumex-one] BUMEX One's my-work route: a shareholder has none (one/one-role.ts)
  const modules: Item[] = entity.isHolding
    ? [{ id: 'penthouse', icon: 'penthouse', label: t('room_penthouse'), room: 'penthouse', off: !allowed('penthouse') }]
    : [
        { id: 'accounting', icon: 'accounting', label: t('room_accounting'), badge: f.drafts, room: 'accounting', off: !allowed('accounting') },
        { id: 'bank', icon: 'bank', label: t('room_bank'), badge: f.unmatchedBank, room: 'bank', off: !allowed('bank') },
        { id: 'clients', icon: 'clients', label: t('room_clients'), badge: f.overdueCount, room: 'clients', off: !allowed('clients') },
        { id: 'missions', icon: 'missions', label: t('room_missions'), badge: f.lateEngagements, room: 'missions', off: !allowed('missions') },
        { id: 'suppliers', icon: 'suppliers', label: t('room_suppliers'), badge: f.pendingApprovals, room: 'suppliers', off: !allowed('suppliers') },
        { id: 'assets', icon: 'assets', label: t('room_assets'), room: 'assets', off: !allowed('assets') },
        { id: 'hr', icon: 'hr', label: t('room_hr'), room: 'hr', off: !allowed('hr') },
        { id: 'tax', icon: 'tax', label: t('room_tax'), room: 'tax', off: !allowed('tax') },
      ];
  // [bumex-one] the person's work together (asked on 2026-10-27): My day, My work, the tasks, the time, the archives
  const work: Item[] = [
    ...(myWork ? [{ id: 'mywork', icon: 'mywork', label: t('nav_mywork'), room: 'mywork' } as Item] : []), // [bumex-one] not a shareholder's
    { id: 'tasks', icon: 'tasks', label: t('nav_tasks'), badge: ts.overdue, room: 'tasks' },
    { id: 'time', icon: 'clock', label: t('nav_time'), room: 'time' }, // [bumex-one] BUMEX One's timesheet (vanguard/one/Time.tsx)
    { id: 'archives', icon: 'archives', label: t('nav_archives'), badge: toArchive, room: 'archives', off: entity.isHolding || !allowed('archives') },
  ];
  const reports: Item = { id: 'reports', icon: 'reports', label: t('nav_reports'), room: 'reports' };
  const open = (item: Item) => {
    if (item.off || !item.room) return;
    if (ui.room === item.room) { openRoom(null); return; }
    openRoom(item.room);
  };
  const settings: Item = { id: 'settings', icon: 'settings', label: t('nav_settings'), room: 'settings' };
  const docs: Item = { id: 'docs', icon: 'help', label: t('nav_docs'), room: 'docs' }; // [bumex-one] the user documentation (2026-11-28)
  return { entity, entityId, floors, atOverview, modules, work, reports, settings, docs, open };
}

// [mobile] the floors, as the rail's flyout lists them (and the phone's "Plus" sheet)
export function FloorList({ onPick }: { onPick: () => void }) {
  const { state, ui, setUi, goFloor, openRoom } = useStore();
  const { floors, entityId } = useNavItems();
  const say = useSay();
  return (
    <>
      {floors.map((f) => (
        <button
          key={f.entity.id}
          role="menuitem"
          className={`${f.entity.id === entityId ? 'cur' : ''} ${f.visible ? '' : 'off'}`}
          disabled={!f.visible}
          onClick={() => {
            onPick();
            setUi({ entityId: f.entity.id }); openRoom(f.entity.isHolding ? 'penthouse' : ['tasks', 'reports', 'settings', 'archives', 'overview', 'missions', 'docs'].includes(ui.room ?? '') ? ui.room : 'overview'); // [bumex-one] the floor's overview first
          }}
        >
          <span><b>{f.entity.isTest ? '−1' : state.entities.filter((e) => !e.isTest).length - f.entity.floorOrder}</b> {f.entity.name}<span className="small muted" style={{ marginLeft: 6 }}>{f.entity.activity}</span></span>
          {f.visible ? <FloorLamps f={f} /> : <span className="small">{say('non autorisé', 'not authorised')}</span>}
        </button>
      ))}
    </>
  );
}

export function Sidebar() {
  const { ui, t, setUi, goTower, openRoom, state } = useStore();
  const { entity, atOverview, modules, work, reports, settings, docs, open } = useNavItems();
  const { tablet } = useScreen(); // [mobile] on a tablet the opened rail floats over the page (responsive.css)
  const say = useSay(); // Btn below is drawn with Sidebar's say (no hook of its own)
  const Btn = ({ item, on }: { item: Item; on: boolean }) => (
    <button className={`sb-item ${on ? 'on' : ''} ${item.off ? 'off' : ''}`} onClick={() => open(item)} aria-label={item.label} aria-current={on ? 'page' : undefined} disabled={item.off}>
      <Icon name={item.icon} filled={on} />
      <span className="lbl">{item.label}</span>
      {item.badge ? <span className="badge">{item.badge}</span> : null}
      <span className="tip">{item.label}{item.off ? say(' · accès non autorisé', ' · access not authorised') : ''}{item.kbd ? <kbd>{item.kbd}</kbd> : null}</span>
    </button>
  );
  // [bumex-one] Fluent's nav drawer (2026-11-19): the floor at the top (its square, its name, the floors in a menu), then
  // the floor's overview, the person's work and the modules under their names; folded by the title bar's button
  const floorNo = entity.isTest ? '−1' : String(state.entities.filter((e) => !e.isTest).length - entity.floorOrder);
  const where = entity.isHolding ? t('penthouse') : entity.isTest ? (ui.lang === 'fr' ? 'Sous-sol · test' : 'Basement · test') : `${t('floor')} ${floorNo}`;
  return (
    <>
    {tablet && ui.sidebarOpen && <div className="rail-back" onClick={() => setUi({ sidebarOpen: false })} />}
    <nav className={`rail ${ui.sidebarOpen ? 'open' : ''}`} aria-label="Navigation">
      <div className="grp">
        <button className={`sb-item sb-entity ${ui.flyout === 'floors' ? 'on' : ''}`} onClick={() => setUi({ flyout: ui.flyout === 'floors' ? null : 'floors' })} aria-label={t('nav_floors')} aria-haspopup="menu" aria-expanded={ui.flyout === 'floors'}>
          <span className="ent-logo" aria-hidden="true">{entity.code.slice(0, 3)}</span>
          <span className="lbl"><b>{entity.name}</b><small>{where}</small></span>
          <span className="chev" aria-hidden="true"><Icon name="chevronDown" size={16} /></span>
          <span className="tip">{t('nav_floors')} · {entity.name}</span>
        </button>
        <button className={`sb-item ${atOverview ? 'on' : ''}`} onClick={() => openRoom('overview')} aria-label={t('nav_overview')}>
          <Icon name="overview" filled={atOverview} />
          <span className="lbl">{t('nav_overview')}</span>
          <span className="tip">{t('nav_overview')}<kbd>{say('Échap', 'Esc')}</kbd></span>
        </button>
      </div>
      {ui.flyout === 'floors' && (
        <>
          <div className="flyout-back" onClick={() => setUi({ flyout: null })} />
          <div className="flyout" role="menu" aria-label={t('nav_floors')}>
            <h2>{say(`Groupe BUMEX · ${state.entities.filter((e) => !e.isTest).length} entités`, `BUMEX Group · ${state.entities.filter((e) => !e.isTest).length} entities`)}</h2>{/* [bumex-one] the real count, not a written "8" (2026-11-30) */}
            <FloorList onPick={() => setUi({ flyout: null })} />
          </div>
        </>
      )}
      <div className="grp">
        <div className="grp-h">{t('grp_work')}</div>
        <MyDayButton />{/* [bumex-one] the home's panel */}
        {work.map((m) => <Btn key={m.id} item={m} on={ui.room === m.room} />)}
      </div>
      <div className="grp">
        <div className="grp-h">{t('grp_modules')}</div>
        {modules.map((m) => <Btn key={m.id} item={m} on={ui.room === m.room} />)}
        <Btn item={reports} on={ui.room === 'reports'} />
      </div>
      <div className="grow" />
      <div className="grp">
        <Btn item={docs} on={ui.room === 'docs'} />{/* [bumex-one] */}
        <Btn item={settings} on={ui.room === 'settings'} />
      </div>
    </nav>
    </>
  );
}
