import { useEffect, useState, type KeyboardEvent } from 'react'; // [bumex-one] KeyboardEvent: the billing rows open from the keyboard
import { groupFigures, archiveStatus, planningCalendar, canOpenRoom, fmt, r2, type Id, type Engagement } from '@bumex/domain'; // [bumex-one] archiveStatus, canOpenRoom, Engagement: the billing tab
import { intercompanyInvoices, fmtDate, type GroupFloor, type GroupRate } from '@bumex/domain'; // [bumex-one] the holding's figures in the group's currency (2026-11-30)
import { useStore } from '../../store';
import { Chip, D, STATUS_KIND, STATUS_FR, StatusChip, Tabs } from '../common';
import { FloorLamps, worstSignal } from '../../one/FloorLamps'; // [bumex-one] the lamps say what they are; the 3D building retired (2026-11-28)
import { PlanningView, AvailabilityView } from './Planning';
import { MissionList } from '../../one/MissionList'; // [bumex-one] missions are BUMEX One's projects: cards or a list
import { useSay } from '../../one/say'; // [bumex-one]
import { WeekView } from '../../one/Week'; // [bumex-one] BUMEX One's weekly planning
import { MissionPanel } from '../../one/Mission'; // [bumex-one] a mission's page (BUMEX One's project page)
import { CalendarView } from '../../one/Calendar'; // [bumex-one] BUMEX One's Calendar
import { MilestonesView } from '../../one/Milestones'; // [bumex-one] BUMEX One's Roadmap
import { PageRefresh } from '../../one/PageRefresh'; // [bumex-one] ↻ at the right of the header (2026-11-22)
import { ArchiveDialog } from '../../one/ArchiveBox'; // [bumex-one] archiving a finished file asks its kind, boxes, retention and notes (2026-11-29)
import { knownTab } from '../../one/tabs'; // [bumex-one] an unknown tab opens the default one (2026-11-29)
import { useRoomTab, useShowTab } from '../../one/room-tab'; // [bumex-one] the holding's tabs, the header's "?" (2026-11-30)
import { leavePage } from '../../one/back'; // [bumex-one] the mission page's own Back (2026-11-29)
// [bumex-one] bilingual: every text follows the person's language, say('français', 'English') (vanguard/one/say.ts, 2026-11-21)

type MissionsTab = 'board' | 'week' | 'calendar' | 'milestones' | 'billing' | 'planning' | 'availability'; // [bumex-one] week, calendar, milestones, billing
// [bumex-one] the tabs a link may ask for, and a mission's page (2026-11-29)
const MISSIONS_TABS: readonly MissionsTab[] = ['board', 'week', 'calendar', 'milestones', 'billing', 'planning', 'availability'];
const MISSION_PAGE = /^mission:[^:]+$/;

export function MissionsPanel({ entityId, initialTab }: { entityId: Id; initialTab?: string | null }) {
  const { state, t } = useStore();
  const say = useSay(); // [bumex-one]
  const [tab, setTab] = useState<MissionsTab>(knownTab(initialTab, MISSIONS_TABS, MISSION_PAGE) ?? 'board'); // [bumex-one] an unknown tab: the default one
  // [bumex-one] the tab cleared (Back, Escape: one/back.ts) closes a mission's page, back to the list; an unknown one changes nothing
  useEffect(() => { const asked = knownTab(initialTab, MISSIONS_TABS, MISSION_PAGE); if (asked) setTab(asked); else if (!initialTab) setTab((was) => (was.startsWith('mission:') ? 'board' : was)); }, [initialTab]);
  // [bumex-one] a tab picked here is the room's (ui.tab), so opening a mission again, even the one just left, always opens it (2026-11-29)
  const pick = (next: MissionsTab) => { setTab(next); useStore.getState().setUi({ tab: next }); };
  useShowTab('missions', tab); // [bumex-one] the tab shown, for the header's "?" (one/room-tab.ts, 2026-11-30)
  const cal = planningCalendar(state, entityId, state.today, 1);
  const tabs = [
    { id: 'board' as MissionsTab, label: 'Missions' },
    { id: 'week' as MissionsTab, label: say('Semaine', 'Week') }, // [bumex-one] the tickets' week (vanguard/one/Week.tsx)
    { id: 'calendar' as MissionsTab, label: say('Calendrier', 'Calendar') }, // [bumex-one] vanguard/one/Calendar.tsx
    { id: 'milestones' as MissionsTab, label: say('Jalons', 'Milestones') }, // [bumex-one] vanguard/one/Milestones.tsx
    { id: 'billing' as MissionsTab, label: say('Facturation', 'Billing') }, // [bumex-one] the work to invoice and the finished files, off the list (2026-10-28)
    { id: 'planning' as MissionsTab, label: <>Planning {cal.overloaded ? <Chip kind="crit">{say(`${cal.overloaded} surcharge`, `${cal.overloaded} overloaded`)}</Chip> : cal.free ? <Chip kind="good">{say(`${cal.free} dispo.`, `${cal.free} available`)}</Chip> : null}</> },
    { id: 'availability' as MissionsTab, label: say('Disponibilités', 'Availability') },
  ];
  return (
    <>
      <div className="sheet-head"><h1>{t('room_missions')}</h1><Tabs tabs={tabs} value={tab} onChange={pick} /><PageRefresh /></div>{/* [bumex-one] pick: 2026-11-29 */}
      <div className="sheet-body">
        {/* [bumex-one] "mission:<project>" opens that mission's page */}
        {tab.startsWith('mission:') && <MissionPanel key={tab} projectId={tab.split(':')[1]} onClose={() => leavePage('board')} />}{/* [bumex-one] back to the list, no entry added (one/back.ts, 2026-11-29) */}
        {tab === 'board' && <MissionList entityId={entityId} />}
        {tab === 'billing' && <Billing entityId={entityId} />}
        {tab === 'week' && <WeekView entityId={entityId} />}
        {tab === 'calendar' && <CalendarView entityId={entityId} />}
        {tab === 'milestones' && <MilestonesView entityId={entityId} />}
        {tab === 'planning' && <PlanningView entityId={entityId} />}
        {tab === 'availability' && <AvailabilityView entityId={entityId} />}
      </div>
    </>
  );
}

// [bumex-one] The board of desks by stage gave way to the mission list (vanguard/one/MissionList.tsx, 2026-10-28); what
// stays here is the ERP's billing side: the work in progress to invoice and the finished files, with their archive.
function Billing({ entityId }: { entityId: Id }) {
  const { state, t, openArchive } = useStore();
  const say = useSay();
  const [archiving, setArchiving] = useState<Engagement | null>(null); // [bumex-one] the file being archived (ArchiveDialog)
  const rows = state.engagements.filter((e) => e.entityId === entityId);
  // [bumex-one] the earned value (2026-11-29: time spent was valued at an invented 20 000 an hour). A fixed fee: the fee
  // times the share of the hours budget used (at most all of it). Time spent: the hours logged at the mission's own
  // rate, its fee over its hours budget; without both, the mission is not valued and only its hours are shown.
  const rateOf = (e: Engagement) => ((e.fixedFee ?? 0) > 0 && e.budgetHours > 0 ? (e.fixedFee ?? 0) / e.budgetHours : null);
  const wip = rows.filter((e) => e.status === 'active').map((e) => {
    if (e.feeType === 'fixed') return { e, rate: null, value: r2((e.fixedFee ?? 0) * Math.min(1, e.budgetHours ? e.actualHours / e.budgetHours : 0)) as number | null };
    const rate = rateOf(e);
    return { e, rate, value: rate === null ? null : r2(e.actualHours * rate) };
  });
  const toInvoice = wip.filter((w) => (w.value === null ? w.e.actualHours > 0 : w.value - w.e.invoicedToDate > 0));
  const totalWip = r2(toInvoice.reduce((a, w) => a + (w.value === null ? 0 : w.value - w.e.invoicedToDate), 0));
  const unvalued = toInvoice.filter((w) => w.value === null).length;
  // [bumex-one] finished files, the last finished first: the day each was set « Terminée » (0028), else its deadline
  const finishedOn = (e: Engagement) => e.completedAt ?? (e.deadline.startsWith('9999') ? '' : e.deadline);
  const completed = rows.filter((e) => e.status === 'completed').sort((a, b) => (finishedOn(a) < finishedOn(b) ? 1 : -1));
  const unarchived = completed.filter((e) => !e.archiveId).length;
  // [bumex-one] a mission opens by its own id when the state names no project for it
  const openMission = (e: Engagement) => useStore.getState().openRoom('missions', `mission:${(e as { projectId?: string }).projectId ?? e.id}`);
  const rowKey = (e: Engagement) => (k: KeyboardEvent) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); openMission(e); } }; // [bumex-one] the keyboard opens a row too
  // [bumex-one] archiving needs the Archives module (the server refuses it otherwise): the button is shown to who has it.
  // It opens the Archives room's dialog (one/ArchiveBox.tsx: kind, boxes, retention, notes; its toast names the box,
  // « Dossier archivé · ARC-… »), then the box on the rack (2026-11-29: archived at once with the defaults, the toast
  // was the button's label)
  const canArchive = canOpenRoom(state, entityId, 'archives');
  return (
    <>
      {archiving && <ArchiveDialog engagement={archiving} onClose={() => setArchiving(null)} onArchived={(id) => openArchive(id)} />}{/* [bumex-one] */}
      <div className="ov-figs">
        <div className="ov-fig"><span className="ov-fig-v">{fmt(totalWip, 0)}</span><span className="ov-fig-l">{say('Travaux en cours à facturer', 'Work in progress to invoice')}</span></div>
        <div className="ov-fig"><span className="ov-fig-v">{toInvoice.length}</span><span className="ov-fig-l">{say('Missions avec du travail à facturer', 'Missions with work to invoice')}</span></div>
        <div className={`ov-fig ${unarchived ? 'warn' : 'good'}`}><span className="ov-fig-v">{unarchived}</span><span className="ov-fig-l">{say('Dossiers terminés à archiver', 'Finished files to archive')}</span></div>
      </div>
      <div className="card flush">
        <table>
          <thead><tr><th>{say('Travaux en cours à facturer', 'Work in progress to invoice')}</th><th>{say('Honoraires', 'Fee')}</th><th className="num">{say('Heures', 'Hours')}</th><th className="num">{say('Valeur acquise', 'Earned value')}</th><th className="num">{say('Déjà facturé', 'Invoiced')}</th><th className="num">WIP</th></tr></thead>
          <tbody>
            {/* [bumex-one] a row opens its mission from the keyboard too (Tab, then Enter); a time-spent fee shows its rate, an unvalued one « — » */}
            {toInvoice.map((w) => <tr key={w.e.id} className="click" tabIndex={0} onClick={() => openMission(w.e)} onKeyDown={rowKey(w.e)}><td><b>{w.e.name}</b><div className="small muted mono">{w.e.code}</div></td><td>{w.e.feeType === 'fixed' ? `${say('Forfait', 'Fixed')} ${fmt(w.e.fixedFee ?? 0, 0)}` : `${say('Temps passé', 'Time spent')}${w.rate !== null ? ` · ${fmt(w.rate, 0)}${say(' /h', '/h')}` : ''}`}</td><td className="num">{w.e.actualHours}</td>{w.value === null ? <td colSpan={3} className="num muted" title={say("Sans honoraires ou sans budget d'heures, le temps passé n'a pas de taux : la mission n'est pas valorisée.", 'Without a fee or an hours budget, time spent has no rate: the mission is not valued.')}>{say('non valorisé · taux inconnu', 'not valued · no rate')}</td> : <><td className="num">{fmt(w.value, 0)}</td><td className="num">{fmt(w.e.invoicedToDate, 0)}</td><td className="num">{fmt(r2(w.value - w.e.invoicedToDate), 0)}</td></>}</tr>)}
            {!toInvoice.length && <tr><td colSpan={6} className="muted" style={{ padding: 14 }}>{say('Rien à facturer pour le moment.', 'Nothing to invoice for now.')}</td></tr>}
          </tbody>
          {toInvoice.length > 0 && <tfoot><tr><td colSpan={5}>{say('Total WIP', 'Total WIP')}{unvalued ? <span className="small muted"> · {say(`hors ${unvalued} mission(s) non valorisée(s)`, `excluding ${unvalued} unvalued mission(s)`)}</span> : null}</td><td className="num">{fmt(totalWip, 0)}</td></tr></tfoot>}
        </table>
        {/* [bumex-one] how the earned value is reckoned (2026-11-29) */}
        <div className="small muted" style={{ padding: 10 }}>{say("Valeur acquise : au forfait, les honoraires × la part du budget d'heures consommée (100 % au plus) ; au temps passé, les heures saisies × le taux de la mission (honoraires ÷ budget d'heures). Une mission au temps passé sans honoraires ou sans budget d'heures n'est pas valorisée : seules ses heures sont montrées. WIP = valeur acquise − déjà facturé.", 'Earned value: on a fixed fee, the fee × the share of the hours budget used (100% at most); on time spent, the hours logged × the mission’s rate (fee ÷ hours budget). A time-spent mission without a fee or an hours budget is not valued: only its hours are shown. WIP = earned value − invoiced.')}</div>
      </div>
      <div className="card flush">
        <table>
          <thead><tr><th>{say('Dossiers terminés', 'Finished files')} · {completed.length}</th><th>Client</th><th>{say('Terminé le', 'Finished on')}</th><th className="num">{say('Honoraires', 'Fee')}</th><th>Archive</th><th></th></tr></thead>
          <tbody>
            {completed.map((e) => {
              const arc = e.archiveId ? state.archives.find((a) => a.id === e.archiveId) : null;
              return (
                <tr key={e.id}>
                  <td><button className="linkish" onClick={() => openMission(e)}><b>{e.name}</b></button><div className="small muted mono">{e.code}</div></td>
                  <td>{state.customers.find((c) => c.id === e.customerId)?.name}</td>
                  {/* [bumex-one] the day it was set « Terminée » (0028); one finished before the app kept it shows its deadline, said as such */}
                  <td>{e.completedAt ? <D iso={e.completedAt} /> : finishedOn(e) ? <span title={say("Date de fin non enregistrée : la mission a été terminée avant que l'application ne la garde. L'échéance est montrée.", 'Completion date not recorded: the mission was completed before the app kept it. The deadline is shown.')}><D iso={finishedOn(e)} /> <span className="small muted">{say('(échéance)', '(deadline)')}</span></span> : '—'}</td>
                  <td className="num">{fmt(e.fixedFee ?? 0, 0)}</td>
                  {/* [bumex-one] coloured by the status the retention date gives (archiveStatus: a box past it is due for destruction), not the stored one */}
                  <td>{arc ? (() => { const st = archiveStatus(arc, state.today); return <span title={t(`arc_${st === 'retrieved' ? 'retrieved' : st === 'pending_destruction' ? 'pending' : 'archived'}`)}><Chip kind={st === 'retrieved' ? 'warn' : st === 'pending_destruction' ? 'crit' : 'good'}>{arc.reference} · {arc.bay}·{arc.shelf}·{arc.slot}</Chip></span>; })() : <Chip kind="warn">{t('arc_queue')}</Chip>}</td>
                  <td>{!canArchive ? null : arc ? <button className="btn sm" onClick={() => openArchive(arc.id)}>{t('rack_view')}</button> : <button className="btn sm primary" onClick={() => setArchiving(e)}>{t('arc_archive_now')}</button>}</td>{/* [bumex-one] with the Archives module only; the dialog first */}
                </tr>
              );
            })}
            {!completed.length && <tr><td colSpan={6} className="muted" style={{ padding: 14 }}>{say('Aucun dossier terminé.', 'No finished file.')}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

const PENTHOUSE_TABS = ['board', 'ic'] as const; // [bumex-one] the tabs a link may ask for (2026-11-30)

export function PenthousePanel() {
  const { state, t, goFloor, openRoom } = useStore();
  const say = useSay();
  const g = groupFigures(state);
  const asked = useStore((s) => s.ui.tab); // [bumex-one] ?room=penthouse&tab=ic opens the intercompany tab (2026-11-30)
  const [tab, setTab] = useRoomTab<'board' | 'ic'>('penthouse', asked, PENTHOUSE_TABS, 'board'); // [bumex-one] a tab picked is the room's (ui.tab, one/room-tab.ts)
  const ic = intercompanyInvoices(state); // [bumex-one] the engine's list (the test floor apart), as the totals count it
  // [bumex-one] every amount is in the group's currency, converted at a rate said under the table; a floor not seen or
  // without a rate is shown apart and left out of the totals (2026-11-30)
  const cur = g.currency;
  const rateText = (r: GroupRate) => `${r.from} → ${r.to} ${fmt(r.rate, 4)} ${say('du', 'of')} ${fmtDate(r.date)}${r.source ? ` (${r.source})` : ''}`;
  const signalWord = (w: ReturnType<typeof worstSignal>) => ({ good: say('Dans les seuils', 'Within thresholds'), warn: say('Attention', 'Attention'), crit: say('Action requise', 'Action needed'), off: say('Non autorisé', 'Not authorised') })[w];
  const amount = (f: GroupFloor, own: number, inGroup: number) => <td className="num" title={f.rate ? `${fmt(own, 0)} ${f.entity.functionalCurrency} × ${fmt(f.rate.rate, 4)}` : undefined}>{fmt(inGroup, 0)}</td>;
  const hidden = g.floors.filter((f) => f.standing === 'hidden');
  const noRate = g.floors.filter((f) => f.standing === 'no_rate');
  const floorOf = (id: Id) => g.floors.find((f) => f.entity.id === id);
  return (
    <>
      <div className="sheet-head">{/* [bumex-one] Fluent's page header, as every room's (2026-11-19) */}
        <h1>{t('room_penthouse')}</h1>
        {/* [bumex-one] the shared tabs (role=tab, aria-selected, a tablist), 2026-11-30 */}
        <Tabs tabs={[{ id: 'board' as const, label: say('Tableau de bord', 'Dashboard') }, { id: 'ic' as const, label: `${say('Intercos', 'Intercompany')} · ${ic.length}` }]} value={tab} onChange={setTab} />
        <PageRefresh />
      </div>
      <div className="sheet-body">
        {tab === 'board' ? (
          <>
            <div className="grid4">
              <div className="kpi"><div className="l">{say(`Chiffre d'affaires consolidé (${cur})`, `Consolidated revenue (${cur})`)}</div><div className="v">{fmt(g.consolidatedRevenue, 0)}</div><div className="l">{say(`après élimination de ${fmt(g.intercompanyRevenue, 0)} d'intercos`, `after eliminating ${fmt(g.intercompanyRevenue, 0)} of intercompany`)}</div></div>
              <div className="kpi"><div className="l">{say(`Résultat cumulé des entités (${cur})`, `Combined result of the entities (${cur})`)}</div><div className="v">{fmt(g.result, 0)}</div></div>
              <div className="kpi"><div className="l">{say(`Trésorerie groupe (contre-valeur ${cur})`, `Group treasury (${cur} equivalent)`)}</div><div className="v">{fmt(g.cash, 0)}</div></div>
              {/* [bumex-one] red only when something is overdue (2026-11-30) */}
              <div className="kpi"><div className="l">{say(`Créances en retard · groupe (${cur})`, `Overdue receivables · group (${cur})`)}</div><div className="v" style={g.overdue > 0 ? { color: 'var(--crit)' } : undefined}>{fmt(g.overdue, 0)}</div><div className="l">{say(`${g.overdueCount} facture${g.overdueCount > 1 ? 's' : ''}`, `${g.overdueCount} invoice${g.overdueCount === 1 ? '' : 's'}`)}</div></div>
            </div>
            <div className="card flush">
              <table>
                <thead><tr><th>{say('Entité', 'Entity')}</th><th>{say('Devise', 'Currency')}</th><th>{say('Plan', 'Chart')}</th><th className="num">{say(`CA (${cur})`, `Revenue (${cur})`)}</th><th className="num">{say(`Résultat (${cur})`, `Result (${cur})`)}</th><th className="num">{say(`Trésorerie (${cur})`, `Treasury (${cur})`)}</th><th className="num">{say(`En retard (${cur})`, `Overdue (${cur})`)}</th><th>{say('Missions en retard', 'Late missions')}</th><th className="num">{say('Brouillons', 'Drafts')}</th><th>{say('Signaux', 'Signals')}</th><th></th></tr></thead>
                <tbody>
                  {g.floors.map((f) => (
                    <tr key={f.entity.id}><td>{f.entity.name}</td><td>{f.entity.functionalCurrency}</td><td>{f.entity.coaTemplate}</td>
                      {/* [bumex-one] a floor not seen shows no zeros; a floor without a rate shows its own figures apart (2026-11-30) */}
                      {f.standing === 'hidden' ? <td colSpan={7} className="small muted">{say('Non autorisé : vous ne voyez pas cette entité, elle est exclue des totaux', 'Not authorised: you do not see this entity, it is left out of the totals')}</td>
                        : f.standing === 'no_rate' ? <td colSpan={4} className="small"><Chip kind="warn">{say(`Non converti : aucun taux ${f.entity.functionalCurrency} → ${cur}`, `Not converted: no ${f.entity.functionalCurrency} → ${cur} rate`)}</Chip> <span className="muted">{say(`CA ${fmt(f.revenue, 0)} · trésorerie ${fmt(f.cash, 0)} ${f.entity.functionalCurrency}, exclus des totaux`, `Revenue ${fmt(f.revenue, 0)} · treasury ${fmt(f.cash, 0)} ${f.entity.functionalCurrency}, left out of the totals`)}</span></td>
                        : <>{amount(f, f.revenue, f.inGroup!.revenue)}{amount(f, f.result, f.inGroup!.result)}{amount(f, f.cash, f.inGroup!.cash)}{amount(f, f.overdue, f.inGroup!.overdue)}</>}
                      {f.standing !== 'hidden' && <><td>{f.lateEngagements} / {f.engagements}</td><td className="num">{f.drafts}</td>
                        <td><span className="sigs"><FloorLamps f={f} /> <Chip kind={worstSignal(f) === 'off' ? 'dim' : worstSignal(f)}>{signalWord(worstSignal(f))}</Chip></span></td></>}
                      <td>{f.visible && !f.entity.isHolding && <button className="btn sm" onClick={() => { goFloor(f.entity.id); openRoom(null); }}>{say('Ouvrir', 'Open')}</button>}</td></tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><td colSpan={3}>{say('Somme des entités', 'Sum of the entities')}</td><td className="num">{fmt(g.sumRevenue, 0)}</td><td className="num">{fmt(g.result, 0)}</td><td className="num">{fmt(g.cash, 0)}</td><td className="num">{fmt(g.overdue, 0)}</td><td colSpan={4}></td></tr>
                  <tr><td colSpan={3}>{say('Éliminations intercos (frais de gestion, refacturations)', 'Intercompany eliminations (management fees, recharges)')}</td><td className="num" style={{ color: 'var(--crit)' }}>−{fmt(g.intercompanyRevenue, 0)}</td><td colSpan={7}></td></tr>
                  <tr style={{ background: 'var(--brand-tint)' }}><td colSpan={3}>{say(`Consolidé · ${cur} · plan groupe`, `Consolidated · ${cur} · group chart`)}</td><td className="num">{fmt(g.consolidatedRevenue, 0)}</td><td className="num">{fmt(g.result, 0)}</td><td className="num">{fmt(g.cash, 0)}</td><td className="num">{fmt(g.overdue, 0)}</td><td colSpan={4}></td></tr>
                </tfoot>
              </table>
            </div>
            {/* [bumex-one] what the figures are, as the engine computes them (signals.ts groupFigures), 2026-11-30 */}
            <div className="small muted">
              {say(`Montants en ${cur}, la devise du groupe.`, `Amounts in ${cur}, the group's currency.`)}{' '}
              {g.rates.length > 0 && say(`Converti au dernier taux connu de la table des taux (Paramètres › Taux de change) : ${g.rates.map(rateText).join(' ; ')}.`, `Converted at the latest rate in the exchange-rate table (Settings › Exchange rates): ${g.rates.map(rateText).join('; ')}.`)}
              {noRate.length > 0 && <div style={{ color: 'var(--warn)' }}>{say(`Non converti, faute de taux : ${noRate.map((f) => `${f.entity.name} (${f.entity.functionalCurrency} → ${cur})`).join(', ')}. Ses montants sont exclus des totaux ; saisissez le taux dans Paramètres › Taux de change.`, `Not converted, no rate: ${noRate.map((f) => `${f.entity.name} (${f.entity.functionalCurrency} → ${cur})`).join(', ')}. Its amounts are left out of the totals; enter the rate in Settings › Exchange rates.`)}</div>}
              {hidden.length > 0 && <div>{say(`Les totaux excluent ${hidden.length} entité${hidden.length > 1 ? 's' : ''} que vous ne voyez pas.`, `The totals leave out ${hidden.length} entit${hidden.length === 1 ? 'y' : 'ies'} you do not see.`)}</div>}
            </div>
          </>
        ) : (
          <div className="card flush">
            <table>
              <thead><tr><th>Document</th><th>{say('De', 'From')}</th><th>{say('Vers', 'To')}</th><th>Date</th><th className="num">{say('HT', 'Excl. tax')}</th><th className="num">{say('TTC', 'Incl. tax')}</th><th>{say('Statut', 'Status')}</th><th>{say(`Élimination (${cur})`, `Elimination (${cur})`)}</th></tr></thead>
              <tbody>
                {ic.map((i) => {
                  const c = state.customers.find((x) => x.id === i.customerId)!;
                  const from = floorOf(i.entityId); // [bumex-one] eliminated in the group's currency when its floor is counted
                  return <tr key={i.id}><td className="mono">{i.number}</td><td>{state.entities.find((e) => e.id === i.entityId)?.name}</td><td>{state.entities.find((e) => e.id === c.groupEntityId)?.name}</td><td><D iso={i.date} /></td><td className="num">{fmt(i.totalHt, 0)} <span className="small muted">{i.currency}</span></td><td className="num">{fmt(i.totalTtc, 0)} <span className="small muted">{i.currency}</span></td><td><StatusChip status={i.status} /></td>
                    <td>{from?.standing === 'counted' ? <Chip kind="good">{say('CA éliminé', 'Revenue eliminated')} · {fmt(r2(i.totalHt * i.fxRate * (from.rate?.rate ?? 1)), 0)}</Chip> : <Chip kind="dim">{say('Non éliminé : entité exclue des totaux', 'Not eliminated: entity left out of the totals')}</Chip>}</td></tr>;
                })}
                {/* [bumex-one] 2026-11-30 */}
                {!ic.length && <tr><td colSpan={8} className="muted" style={{ padding: 14 }}>{say("Aucune facture intercos. Une facture de vente y figure quand elle est comptabilisée et que son client est une entité du groupe (marqué « groupe » dans les fiches clients).", "No intercompany invoice. A sales invoice shows here once it is posted and its customer is a group entity (marked “group” in the customer records).")}</td></tr>}
              </tbody>
            </table>
            {/* [bumex-one] what the app does, no promise (2026-11-30) */}
            <div className="small muted" style={{ padding: 10 }}>{say("Seul le chiffre d'affaires est éliminé : le HT de ces factures est retiré du CA consolidé, au taux de leur entité. L'application ne crée pas la charge chez l'entité destinataire : elle y est saisie comme toute facture fournisseur.", "Only the revenue is eliminated: these invoices' amount excluding tax comes off the consolidated revenue, at their entity's rate. The app does not create the expense at the receiving entity: it is entered there like any supplier invoice.")}</div>
          </div>
        )}
      </div>
    </>
  );
}
