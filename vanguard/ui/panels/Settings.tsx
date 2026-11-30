import { useMemo, useState } from 'react'; // [bumex-one] the tab: one/room-tab.ts useRoomTab (2026-11-30)
import { decideDeletion, pendingDeletions, canDecideDeletions } from '@bumex/domain'; // [bumex-one] accounts: the Permissions tab
import { useStore } from '../../store';
import { Field, Tabs, Chip, saveFile } from '../common';
import { History } from '../../one/History'; // [bumex-one] one history: the ERP's audit and BUMEX One's activity
import { MyAccountPanel } from '../../one/Account'; // [bumex-one]
import { FxRatesPanel } from '../../one/FxRates'; // [bumex-one] the exchange rates (2026-11-17)
import { PermissionsPanel } from '../../one/Permissions'; // [bumex-one] who sees which entity, and which parts of it
import { useSay } from '../../one/say'; // [bumex-one]
import { canOpenRoom as moduleOpens, canUseModule } from '@/lib/erp/engine'; // [bumex-one] the business settings' buttons by access (the engine's: HR's rules need the module, 2026-11-30)
import { tableLabel } from '../../one/labels'; // [bumex-one] a deletion's table said for people (2026-11-30)
import { deciderName, decisionNote, deletionWhen } from '../../one/deletions'; // [bumex-one] dates, names, notes for people (2026-11-30)
import { confirmAsk } from '../../one/ask'; // [bumex-one] approving deletes: asked first (2026-11-30)
import logoImage from '../../assets/logo.jpg'; // [bumex-one] Next imports images as objects
const logo = logoImage.src;
import { Select } from '../Select';
import { NO_FISCAL_YEAR, fiscalYearChoices } from '../../one/fiscal-years'; // [bumex-one] never blank (2026-11-20)
import { setThemePref, useThemePref, type ThemePref } from '@/lib/theme'; // [bumex-one] light or dark (2026-11-19)
import { PageRefresh } from '../../one/PageRefresh'; // [bumex-one] ↻ at the right of the header (2026-11-22)
import { useRoomTab } from '../../one/room-tab'; // [bumex-one] a tab picked is the room's, ui.tab (2026-11-30)
// [bumex-one] bilingual: every text follows the person's language, say('français', 'English') (vanguard/one/say.ts, 2026-11-21)

type Tab = 'general' | 'account' | 'access' | 'rates' | 'deletions' | 'history'; // [bumex-one] account, rates (exchange rates)

const MODULE_LABEL: Record<string, [string, string]> = { accounting: ['Comptabilité', 'Accounting'], bank: ['Trésorerie', 'Treasury'], clients: ['Clients', 'Clients'], suppliers: ['Fournisseurs', 'Suppliers'], missions: ['Missions', 'Missions'], assets: ['Immobilisations', 'Fixed assets'], hr: ['Ressources humaines', 'Human resources'], tax: ['Fiscalité', 'Tax'], archives: ['Archives', 'Archives'], tasks: ['Tâches', 'Tasks'], reports: ['Rapports', 'Reports'], penthouse: ['Holding · consolidé', 'Holding · consolidated'] };

export function SettingsPanel({ initialTab }: { initialTab?: string | null }) {
  const { state, ui, t, setUi, setLang, reset, openRoom, toast } = useStore();
  const admin = state.session.managesAccess === true; // [bumex-one] the role modifiers (0009)
  const say = useSay(); // [bumex-one]
  const tabs: { id: Tab; label: string }[] = [{ id: 'general', label: say('Général', 'General') }, { id: 'account', label: say('Mon compte', 'My account') }, ...(admin ? [{ id: 'access' as Tab, label: say('Permissions', 'Permissions') }] : []), { id: 'rates', label: say('Taux de change', 'Exchange rates') }, { id: 'deletions', label: say(`Demandes de suppression · ${pendingDeletions(state).length}`, `Deletion requests · ${pendingDeletions(state).length}`) }, { id: 'history', label: say('Historique', 'History') }];
  const [tab, setTab] = useRoomTab<Tab>('settings', initialTab, tabs.map((x) => x.id), 'general'); // [bumex-one] a link to another tab while the room is open; a tab picked is the room's (ui.tab, one/room-tab.ts, 2026-11-30)
  return (
    <>
      <div className="sheet-head"><h1>{t('set_title')}</h1><Tabs tabs={tabs} value={tab} onChange={setTab} /><PageRefresh /></div>
      <div className="sheet-body">
        {tab === 'general' && <General />}
        {tab === 'account' && <MyAccountPanel />}{/* [bumex-one] BUMEX One's profile, preferences, security */}
        {tab === 'access' && admin && <PermissionsPanel />}
        {tab === 'rates' && <FxRatesPanel />}
        {tab === 'deletions' && <Deletions />}
        {tab === 'history' && <History />}
        {tab === 'general' && (
          <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <img src={logo} alt="BUMEX" style={{ width: 72, height: 'auto', borderRadius: 2 }} />
            <div>
              <div style={{ fontSize: 16 }}><b style={{ fontWeight: 600 }}>BUMEX</b> Vanguard</div>
              <div className="small muted">{state.group.name} · Nouakchott · Casablanca Finance City</div>{/* [bumex-one] no technical words (2026-11-30) */}
            </div>
          </div>
        )}
      </div>
    </>
  );

  function General() {
    const fys = useMemo(() => fiscalYearChoices(state.fiscalYears.map((f) => f.label), ui.fiscalYearLabel), [state.fiscalYears, ui.fiscalYearLabel]); // [bumex-one] never blank (one/fiscal-years.ts)
    const entities = [...state.entities].sort((a, b) => a.floorOrder - b.floorOrder);
    const exportJson = () => saveFile(`bumex-vanguard-${state.today}.json`, JSON.stringify(state, null, 1), 'application/json', toast);
    const Toggle = ({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) => (
      <label className="row" style={{ borderTopColor: 'var(--line)', color: 'var(--ink)', cursor: 'pointer' }}>
        <span>{label}{sub && <div className="small muted">{sub}</div>}</span>
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      </label>
    );
    const me = state.users.find((u) => u.id === state.session.userId);
    // [bumex-one] the business settings' buttons: only the rooms the person opens on the floor shown (2026-11-30)
    const opens = (room: string) => (ui.entityId ? moduleOpens(state, ui.entityId, room) : canUseModule(state, room));
    const business = ([
      { room: 'accounting', tab: 'coa', label: t('tab_coa') },
      { room: 'tax', tab: 'codes', label: `${t('room_tax')} · ${say('codes', 'codes')}` },
      { room: 'hr', tab: 'rules', label: say('Règles de paie', 'Payroll rules') },
      { room: 'assets', tab: 'categories', label: say("Catégories d'immobilisations", 'Asset categories') },
      { room: 'accounting', tab: 'closing', label: t('tab_closing') },
    ] as const).filter((b) => opens(b.room));
    // say: SettingsPanel's, which this inner component sees (no hook of its own needed)
    const scope = state.session.entityIds === '*' ? say('toutes les entités', 'all entities') : state.session.entityIds.map((id) => state.entities.find((e) => e.id === id)?.name).join(', ');
    const mods = state.session.modules === '*' ? say('tous les modules', 'all modules') : state.session.modules.map((m) => (MODULE_LABEL[m] ? say(MODULE_LABEL[m][0], MODULE_LABEL[m][1]) : m)).join(', ');
    return (
      <div className="grid2">
        <div className="card">
          <h2>{t('set_session')}</h2>
          <div className="row" style={{ borderTop: 0 }}><span>{state.session.actorName}{me ? <div className="small muted">{me.email}</div> : null}</span><Chip kind="good">{t(state.session.role)}</Chip></div>
          <div className="small muted" style={{ margin: '6px 0 10px' }}>{say('Accès :', 'Access:')} {scope} · {mods}</div>
          <div className="grid2">
            <Field label={t('set_lang')}><Select className="in" value={ui.lang} onChange={(e) => setLang(e.target.value as 'fr' | 'en')}><option value="fr">Français</option><option value="en">English</option></Select></Field>
            <Field label={t('fiscal_year')}><Select className="in" value={fys.length ? ui.fiscalYearLabel : ''} disabled={!fys.length} onChange={(e) => setUi({ fiscalYearLabel: e.target.value })}>{fys.length ? fys.map((f) => <option key={f} value={f}>{f}</option>) : <option value="">{ui.lang === 'en' ? NO_FISCAL_YEAR[1] : NO_FISCAL_YEAR[0]}</option>}</Select></Field>
            <ThemeField fr={ui.lang === 'fr'} />{/* [bumex-one] light, dark or the system's (lib/theme.ts) */}
            <Field label={t('set_entity')}><Select className="in" value={ui.entityId ?? ''} onChange={(e) => setUi({ entityId: e.target.value })}>{/* [bumex-one] the floor only: Settings stays open, the holding too (2026-11-30) */}{entities.filter((e) => state.session.entityIds === '*' || state.session.entityIds.includes(e.id)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></Field>
          </div>
          {/* [bumex-one] no demo sign-in: the person is the one signed in to BUMEX One */}
        </div>
        <div className="card set-display">{/* [mobile] hidden on a phone, which has no building (responsive.css) */}
          <h2>{t('set_display')}</h2>
          {/* [bumex-one] the 3D quality and the command bar left with the building (2026-11-28) */}
          <Toggle label={say('Menu latéral déplié', 'Side menu expanded')} value={ui.sidebarOpen} onChange={(v) => setUi({ sidebarOpen: v })} />{/* [bumex-one] said plainly (2026-11-30) */}
        </div>
        <div className="card">
          <h2>{say('Paramétrage métier', 'Business settings')}</h2>
          <div className="small muted">{say("Plans comptables, codes taxe, règles de paie et catégories d'immobilisations se règlent dans leur module, par entité.", 'Charts of accounts, tax codes, payroll rules and asset categories are set in their own module, per entity.')}</div>
          {/* [bumex-one] only the rooms the person opens on the floor shown (2026-11-30) */}
          {business.length ? (
            <div className="actions" style={{ marginTop: 10, justifyContent: 'flex-start', flexWrap: 'wrap' }}>
              {business.map((b) => <button key={`${b.room}-${b.tab}`} className="btn sm" onClick={() => openRoom(b.room, b.tab)}>{b.label}</button>)}
            </div>
          ) : <div className="small muted" style={{ marginTop: 10 }}>{say("Votre accès n'ouvre aucun de ces modules sur cette entité.", 'Your access opens none of these modules on this entity.')}</div>}
        </div>
        <div className="card">
          <h2>{t('set_data')}</h2>
          <div className="small muted">{t('demo_note')} · {say(`${state.entries.length} écritures · ${state.employees.length} collaborateurs · ${state.assets.length} immobilisations · ${state.tasks.length} tâches`, `${state.entries.length} journal entries · ${state.employees.length} employees · ${state.assets.length} fixed assets · ${state.tasks.length} tasks`)}</div>
          <div className="actions" style={{ marginTop: 10, justifyContent: 'flex-start' }}>
            <button className="btn sm" onClick={exportJson}>{say('Exporter les données (JSON)', 'Export data (JSON)')}</button>
            <button className="btn sm" onClick={() => reset()}>{t('reset')}</button>{/* [bumex-one] reloads the database's state */}
          </div>
        </div>
      </div>
    );
  }
}

function Deletions() {
  const { state, ui, t, apply } = useStore();
  const say = useSay();
  // [bumex-one] approving deletes at once and for good: asked first (2026-11-30)
  const approve = async (d: (typeof state.deletionRequests)[number]) => {
    const yes = await confirmAsk({
      title: say(`Supprimer « ${d.label} » ?`, `Delete "${d.label}"?`),
      message: say(`La demande de ${d.requestedByName} est approuvée et l'élément supprimé définitivement. La décision est tracée dans l'historique.`, `${d.requestedByName}'s request is approved and the item deleted for good. The decision is logged in the history.`),
      confirm: say('Approuver et supprimer', 'Approve and delete'),
      danger: true,
    });
    if (yes) apply((s) => decideDeletion(s, d.id, 'approved', note[d.id]), say('Suppression approuvée et exécutée', 'Deletion approved and carried out'));
  };
  const me = { id: state.session.actorId, name: state.session.actorName };
  const can = canDecideDeletions(state);
  const [note, setNote] = useState<Record<string, string>>({});
  const all = [...state.deletionRequests].sort((a, b) => (a.requestedAt < b.requestedAt ? 1 : -1));
  const pending = all.filter((d) => d.status === 'pending');
  const done = all.filter((d) => d.status !== 'pending');
  const row = (d: (typeof all)[number]) => (
    <tr key={d.id}>
      <td className="small">{deletionWhen(d.status === 'pending' ? d.requestedAt : d.decidedAt ?? d.requestedAt, ui.lang)}</td>{/* [bumex-one] said for people; a decided one by its decision's moment (2026-11-30) */}
      <td><b>{d.label}</b><div className="small muted">{tableLabel(d.table, say)} · {state.entities.find((e) => e.id === d.entityId)?.code ?? say('groupe', 'group')}</div></td>
      <td>{d.requestedByName}</td>
      <td className="small">{d.reason}</td>
      <td><Chip kind={d.status === 'pending' ? 'warn' : d.status === 'approved' ? 'good' : 'dim'}>{d.status === 'pending' ? say('En attente', 'Pending') : d.status === 'approved' ? say('Approuvée · supprimé', 'Approved · deleted') : say('Rejetée', 'Rejected')}</Chip>{d.decidedBy ? <div className="small muted">{[deciderName(d, me), d.status !== 'pending' && d.decidedAt ? say(`demandée le ${deletionWhen(d.requestedAt, 'fr')}`, `requested on ${deletionWhen(d.requestedAt, 'en')}`) : '', decisionNote(d.decisionNote, say)].filter(Boolean).join(' · ')}</div> : null}</td>{/* [bumex-one] a name, never an id (2026-11-30) */}
      <td>
        {d.status === 'pending' && can && d.requestedBy !== state.session.actorId && (
          <div className="actions" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
            <input className="in" placeholder={say('Note', 'Note')} aria-label={say('Note de décision', 'Decision note')} style={{ width: 120 }} value={note[d.id] ?? ''} onChange={(e) => setNote({ ...note, [d.id]: e.target.value })} />
            <button className="btn sm danger" onClick={() => void approve(d)}>{say('Approuver', 'Approve')}</button>{/* [bumex-one] asked first (2026-11-30) */}
            <button className="btn sm" onClick={() => apply((s) => decideDeletion(s, d.id, 'rejected', note[d.id]), say('Demande rejetée', 'Request rejected'))}>{say('Rejeter', 'Reject')}</button>
          </div>
        )}
        {d.status === 'pending' && d.requestedBy === state.session.actorId && <span className="small muted">{say('votre demande', 'your request')}</span>}
      </td>
    </tr>
  );
  return (
    <>
      <div className="banner info">{can ? say('Vous approuvez ou rejetez les demandes des autres profils ; chaque décision est tracée. Vous ne pouvez pas trancher votre propre demande.', "You approve or reject other profiles' requests; every decision is logged. You can't decide on your own request.") : t('delete_note_other')}</div>
      <div className="card flush">
        <table>
          <thead><tr><th>{say('Demandée le', 'Requested on')}</th><th>{say('Élément', 'Item')}</th><th>{say('Par', 'By')}</th><th>{say('Motif', 'Reason')}</th><th>{say('Statut', 'Status')}</th><th></th></tr></thead>
          <tbody>{pending.length ? pending.map(row) : <tr><td colSpan={6} className="muted small">{say('Aucune demande en attente', 'No pending requests')}</td></tr>}</tbody>
        </table>
      </div>
      {done.length > 0 && <div className="card flush"><table><thead><tr><th>{say('Traitée', 'Processed')}</th><th>{say('Élément', 'Item')}</th><th>{say('Par', 'By')}</th><th>{say('Motif', 'Reason')}</th><th>{say('Décision', 'Decision')}</th><th></th></tr></thead><tbody>{done.slice(0, 30).map(row)}</tbody></table></div>}
    </>
  );
}


// [bumex-one] The theme (the Fluent redesign, 2026-11-19): light, dark, or the system's
function ThemeField({ fr }: { fr: boolean }) {
  const pref = useThemePref();
  return (
    <Field label={fr ? 'Thème' : 'Theme'}>
      <Select className="in" value={pref} onChange={(e) => setThemePref(e.target.value as ThemePref)}>
        <option value="system">{fr ? 'Celui du système' : "The system's"}</option>
        <option value="light">{fr ? 'Clair' : 'Light'}</option>
        <option value="dark">{fr ? 'Sombre' : 'Dark'}</option>
      </Select>
    </Field>
  );
}
