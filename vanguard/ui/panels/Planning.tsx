import { useMemo, useState, type KeyboardEvent } from 'react'; // [bumex-one] KeyboardEvent: the bars open from the keyboard
import { planningCalendar, availability, assign, updateAssignment, removeAssignment, addDays, fmt, PARTNER_ROLES, type Id, type Assignment } from '@bumex/domain';
import { useStore } from '../../store';
import { Field, Chip, D, downloadXlsx } from '../common';
import { Select } from '../Select';
import { useSay } from '../../one/say';
import { confirmAsk } from '../../one/ask'; // [bumex-one] removing an assignment asks first (2026-11-29)
import { isPhone } from '../../one/screen'; // [bumex-one] a bar tapped on a phone scrolls to its card
// [bumex-one] bilingual: every text follows the person's language, say('français', 'English') (vanguard/one/say.ts, 2026-11-21)

// Napta-like planning: a week grid per person, one bar per assignment, conflicts in red; assignment form on the side.

function weekLabel(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function PlanningView({ entityId }: { entityId: Id }) {
  const { state, apply, toast, openRoom } = useStore(); // [bumex-one] openRoom: « Voir » opens the mission's page
  const say = useSay();
  const [from, setFrom] = useState(addDays(state.today, -14));
  const [weeks, setWeeks] = useState(12);
  const [filter, setFilter] = useState<'all' | 'free' | 'assigned' | 'overloaded'>('all');
  const [engagementFilter, setEngagementFilter] = useState('');
  const [sel, setSel] = useState<Assignment | null>(null);
  const [newFor, setNewFor] = useState<Id | null>(null);
  const cal = useMemo(() => planningCalendar(state, entityId, from, weeks), [state, entityId, from, weeks]);
  const rows = cal.rows.filter((r) => (filter === 'all' || r.status === filter) && (!engagementFilter || r.assignments.some((a) => a.engagement.id === engagementFilter)));
  const entity = state.entities.find((e) => e.id === entityId)!;
  // [bumex-one] the workbook's sheets and headers in the person's language (2026-11-29: French only)
  const exportXlsx = () => downloadXlsx(`planning-${entity.code}-${from}.xlsx`, [{ name: say('Affectations', 'Assignments'), rows: [[say('Collaborateur', 'Employee'), 'Mission', 'Client', say('Début', 'Start'), say('Fin', 'End'), say('Charge', 'Load'), say('Rôle', 'Role')], ...cal.rows.flatMap((r) => r.assignments.map((a) => [`${r.employee.firstName} ${r.employee.lastName}`, `${a.engagement.code} ${a.engagement.name}`, state.customers.find((c) => c.id === a.engagement.customerId)?.name ?? '', a.assignment.start, a.assignment.end, a.assignment.load, a.assignment.role ?? '']))] }, { name: say('Charge par semaine', 'Load per week'), rows: [[say('Collaborateur', 'Employee'), ...cal.weeks.map((w) => `${say('S', 'W')} ${weekLabel(w)}`)], ...cal.rows.map((r) => [`${r.employee.firstName} ${r.employee.lastName}`, ...r.weeks.map((w) => Math.round(w.load * 100))])] }], toast);
  const todayCol = cal.weeks.findIndex((w) => w <= state.today && addDays(w, 6) >= state.today);
  const cols = `220px repeat(${cal.weeks.length}, minmax(64px, 1fr))`;
  return (
    <div className="cols">
      <div className="grow">
        <div className="grid4">
          <div className="kpi"><div className="l">{say('Collaborateurs planifiables', 'Plannable employees')}</div><div className="v">{cal.rows.length}</div></div>
          <div className="kpi"><div className="l">{say("Disponibles aujourd'hui", 'Available today')}</div><div className="v" style={{ color: 'var(--good)' }}>{cal.free}</div></div>
          <div className="kpi"><div className="l">{say('Affectés', 'Assigned')}</div><div className="v">{cal.assigned}</div></div>
          <div className="kpi"><div className="l">{say('En surcharge · chevauchements', 'Overloaded · overlaps')}</div><div className="v" style={{ color: cal.overloaded ? 'var(--crit)' : undefined }}>{cal.overloaded} · {cal.conflicts.length}</div></div>
        </div>
        <div className="card flush">
          <div style={{ display: 'flex', gap: 8, padding: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Field label={say('À partir du', 'From')}><input className="in mono" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label={say('Semaines', 'Weeks')}><Select className="in" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>{[8, 12, 16, 26].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
            <Field label={say('Statut', 'Status')}><Select className="in" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}><option value="all">{say('Tous', 'All')}</option><option value="free">{say('Disponibles', 'Available')}</option><option value="assigned">{say('Affectés', 'Assigned')}</option><option value="overloaded">{say('Surcharge', 'Overload')}</option></Select></Field>
            <Field label="Mission"><Select recent="missions" className="in" value={engagementFilter} onChange={(e) => setEngagementFilter(e.target.value)}><option value="">{say('Toutes', 'All')}</option>{cal.engagements.map((e) => <option key={e.engagement.id} value={e.engagement.id}>{e.engagement.code} · {e.engagement.name}</option>)}</Select></Field>
            <button className="btn sm" style={{ marginLeft: 'auto' }} onClick={exportXlsx}>{say('Exporter (Excel)', 'Export (Excel)')}</button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <div className="gantt" style={{ gridTemplateColumns: cols, minWidth: 220 + cal.weeks.length * 64 }}>
              <div className="head" style={{ borderLeft: 0 }}>{say('Collaborateur · charge actuelle', 'Employee · current load')}</div>
              {cal.weeks.map((w, i) => <div key={w} className={`head ${i === todayCol ? 'today' : ''}`}>{say('S', 'W')} {weekLabel(w)}</div>)}
              {rows.map((r) => (
                <RowCells key={r.employee.id} row={r} todayCol={todayCol} onPick={(a) => { setSel(a); setNewFor(null); if (isPhone()) window.setTimeout(() => document.querySelector('.cols > .side')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); /* [bumex-one] */ }} onNew={() => { setNewFor(r.employee.id); setSel(null); }} selected={sel?.id ?? null} />
              ))}
              {rows.length === 0 && <div className="name" style={{ gridColumn: `1 / span ${cal.weeks.length + 1}` }}><span className="muted small">{say('Aucun collaborateur dans ce filtre', 'No employees match this filter')}</span></div>}
            </div>
          </div>
          <div className="small muted" style={{ padding: 10 }}>{say('Une barre par affectation (charge en %). Rouge : deux missions la même semaine ou charge au-delà de 100 %. Cliquer une barre pour la modifier, « + » en bout de ligne pour affecter.', 'One bar per assignment (load in %). Red: two missions in the same week or a load above 100%. Click a bar to edit it, or "+" at the end of a row to assign.')}</div>
        </div>
        {cal.conflicts.length > 0 && (
          <div className="card flush">
            <table><thead><tr><th>{say('Chevauchements', 'Overlaps')}</th><th>{say('Semaine', 'Week')}</th><th>Missions</th></tr></thead><tbody>{cal.conflicts.slice(0, 20).map((c, i) => <tr key={i}><td>{c.employee.firstName} {c.employee.lastName}</td><td>{say('S', 'W')} {weekLabel(c.weekStart)}</td><td>{c.engagements.join(' + ')}</td></tr>)}</tbody></table>
          </div>
        )}
        <div className="card flush">
          <table>
            <thead><tr><th>{say('Missions en cours', 'Ongoing missions')}</th><th>Client</th><th>{say('Étape', 'Stage')}</th><th>{say('Échéance', 'Deadline')}</th><th className="num">Budget</th><th className="num">{say('Affectés', 'Assigned')}</th><th></th></tr></thead>
            <tbody>{cal.engagements.map((e) => <tr key={e.engagement.id}><td><b>{e.engagement.name}</b><div className="small muted mono">{e.engagement.code}</div></td><td>{state.customers.find((c) => c.id === e.engagement.customerId)?.name}</td><td>{e.engagement.stage}/5</td><td><D iso={e.engagement.deadline} /></td><td className="num">{e.engagement.budgetHours} h</td><td className="num">{e.assigned ? <Chip kind="good">{e.assigned}</Chip> : <Chip kind="warn">0</Chip>}</td><td><button className="btn sm" onClick={() => openRoom('missions', `mission:${(e.engagement as { projectId?: string }).projectId ?? e.engagement.id}`)}>{say('Voir', 'View')}</button></td>{/* [bumex-one] the mission's page (2026-11-29: it set a focus nothing read) */}</tr>)}</tbody>
          </table>
        </div>
      </div>
      <aside className="side">
        {sel ? <EditAssignment a={sel} onClose={() => setSel(null)} /> : <NewAssignment entityId={entityId} employeeId={newFor} from={from} onDone={() => setNewFor(null)} apply={apply} />}
      </aside>
    </div>
  );
}

function RowCells({ row, todayCol, onPick, onNew, selected }: { row: ReturnType<typeof planningCalendar>['rows'][number]; todayCol: number; onPick: (a: Assignment) => void; onNew: () => void; selected: Id | null }) {
  const say = useSay();
  // [bumex-one] a bar is a button for the keyboard too: Tab reaches it, Enter or Space opens it (2026-11-29)
  const key = (a: Assignment) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(a); } };
  return (
    <>
      <div className="name" style={{ borderLeft: 0 }}>
        <Chip kind={row.status === 'free' ? 'good' : row.status === 'overloaded' ? 'crit' : 'dim'}>{Math.round(row.loadNow * 100)} %</Chip>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }} title={`${row.employee.jobTitle} · ${row.employee.department}`}><b>{row.employee.initials}</b> {row.employee.firstName} {row.employee.lastName}</span>
        <button className="btn sm" style={{ marginLeft: 'auto' }} onClick={onNew} aria-label={say(`Affecter ${row.employee.initials}`, `Assign ${row.employee.initials}`)}>+</button>
      </div>
      {row.weeks.map((w, i) => (
        <div key={w.weekStart} className={`cell ${i === todayCol ? 'today' : ''}`}>
          {w.assignments.map((x, k) => (
            <div key={x.assignment.id} className={`bar ${w.overlap ? 'conflict' : x.assignment.load >= 1 ? 'full' : 'light'} ${selected === x.assignment.id ? 'sel' : ''}`} style={{ top: 3 + k * 12, height: w.assignments.length > 1 ? 11 : 22, lineHeight: w.assignments.length > 1 ? '11px' : '22px', fontSize: w.assignments.length > 1 ? 9 : 11 }} title={`${x.engagement.code} · ${x.engagement.name} · ${x.assignment.start} → ${x.assignment.end} · ${Math.round(x.assignment.load * 100)} %`} onClick={() => onPick(x.assignment)}
              role="button" tabIndex={0} onKeyDown={key(x.assignment)} aria-label={`${row.employee.initials} · ${x.engagement.code} · ${x.engagement.name} · ${Math.round(x.assignment.load * 100)} %`} aria-pressed={selected === x.assignment.id}>{/* [bumex-one] */}
              {x.engagement.code}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

function NewAssignment({ entityId, employeeId, from, onDone, apply }: { entityId: Id; employeeId: Id | null; from: string; onDone: () => void; apply: ReturnType<typeof useStore.getState>['apply'] }) {
  const { state } = useStore();
  const say = useSay();
  const employees =state.employees.filter((e) => e.entityId === entityId && e.status === 'active').sort((a, b) => a.lastName.localeCompare(b.lastName));
  const engagements = state.engagements.filter((e) => e.entityId === entityId && e.status !== 'completed');
  const [emp, setEmp] = useState(employeeId ?? employees[0]?.id ?? '');
  const [tracked, setTracked] = useState(employeeId);
  if (tracked !== employeeId) { setTracked(employeeId); if (employeeId) setEmp(employeeId); }
  const [eng, setEng] = useState(engagements[0]?.id ?? '');
  const [start, setStart] = useState(from > state.today ? from : state.today);
  const [end, setEnd] = useState(addDays(state.today, 13));
  const [load, setLoad] = useState('100');
  const [role, setRole] = useState('');
  const avail = useMemo(() => availability(state, entityId, start, end), [state, entityId, start, end]);
  const mine = avail.find((a) => a.employee.id === emp);
  const save = () => { if (apply((s) => assign(s, { entityId, engagementId: eng, employeeId: emp, start, end, load: (Number(load) || 100) / 100, role: role || undefined }), say('Affectation enregistrée', 'Assignment saved'))) onDone(); };
  // [bumex-one] the form for who may assign (the engine refuses the others): the rest read the planning
  if (![...PARTNER_ROLES, 'manager'].includes(state.session.role)) return <div className="card"><h2>{say('Affectations', 'Assignments')}</h2><div className="small muted">{say('Les associés, le RAF, l’administrateur et les managers affectent les collaborateurs aux missions ; le planning se lit ici.', 'Partners, the finance manager, the administrator and managers assign people to missions; the planning is read here.')}</div></div>;
  return (
    <div className="card">
      <h2>{say('Nouvelle affectation', 'New assignment')}</h2>
      <Field label={say('Collaborateur', 'Employee')}><Select recent="people" className="in" value={emp} onChange={(e) => setEmp(e.target.value)}>{employees.map((e) => <option key={e.id} value={e.id}>{e.initials} · {e.firstName} {e.lastName} · {e.jobTitle}</option>)}</Select></Field>
      <Field label="Mission" style={{ marginTop: 8 }}><Select recent="missions" className="in" value={eng} onChange={(e) => setEng(e.target.value)}>{engagements.map((e) => <option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}</Select></Field>
      <div className="grid2" style={{ marginTop: 8 }}>
        <Field label={say('Début', 'Start')}><input className="in mono" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label={say('Fin', 'End')}><input className="in mono" type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        <Field label={say('Charge (%)', 'Load (%)')}><Select className="in" value={load} onChange={(e) => setLoad(e.target.value)}>{[100, 80, 60, 50, 40, 25, 20].map((n) => <option key={n} value={n}>{n} %</option>)}</Select></Field>
        <Field label={say('Rôle sur la mission', 'Role on the mission')}><input className="in" value={role} onChange={(e) => setRole(e.target.value)} placeholder={say('Chef de mission, senior…', 'Mission lead, senior…')} /></Field>
      </div>
      {mine && <div className={`banner ${mine.free ? 'info' : mine.load + (Number(load) || 100) / 100 > 1.001 ? 'crit' : 'warn'}`} style={{ marginTop: 10 }}>{mine.free ? say('Disponible sur toute la période.', 'Available for the whole period.') : say(`Déjà chargé à ${Math.round(mine.load * 100)} % en moyenne sur la période (${mine.busyDays} jour(s) occupés)${mine.load + (Number(load) || 100) / 100 > 1.001 ? ' · cette affectation créera une surcharge' : ''}.`, `Already loaded at ${Math.round(mine.load * 100)} % on average over the period (${mine.busyDays} busy day(s))${mine.load + (Number(load) || 100) / 100 > 1.001 ? ' · this assignment will create an overload' : ''}.`)}</div>}
      <div className="actions" style={{ marginTop: 10 }}><button className="btn primary" disabled={!emp || !eng || end < start} onClick={save}>{say('Affecter', 'Assign')}</button></div>
      <h2 style={{ marginTop: 14 }}>{say('Disponibles sur la période', 'Available over the period')}</h2>
      <div className="small">{avail.filter((a) => a.free).map((a) => <Chip key={a.employee.id} kind="good">{a.employee.initials}</Chip>)}{avail.every((a) => !a.free) && <span className="muted">{say("personne n'est entièrement libre", 'Nobody is fully available')}</span>}</div>
    </div>
  );
}

function EditAssignment({ a, onClose }: { a: Assignment; onClose: () => void }) {
  const { state, apply } = useStore();
  const say = useSay();
  const emp = state.employees.find((e) => e.id === a.employeeId);
  const eng = state.engagements.find((e) => e.id === a.engagementId);
  const [start, setStart] = useState(a.start);
  const [end, setEnd] = useState(a.end);
  const [load, setLoad] = useState(String(Math.round(a.load * 100)));
  const [role, setRole] = useState(a.role ?? '');
  const [tracked, setTracked] = useState(a.id);
  if (tracked !== a.id) { setTracked(a.id); setStart(a.start); setEnd(a.end); setLoad(String(Math.round(a.load * 100))); setRole(a.role ?? ''); }
  return (
    <div className="card">
      <h2>{say('Affectation', 'Assignment')} · {emp?.initials} · {eng?.code}</h2>
      <div className="small muted">{emp?.firstName} {emp?.lastName} · {eng?.name} · {state.customers.find((c) => c.id === eng?.customerId)?.name}</div>
      <div className="grid2" style={{ marginTop: 8 }}>
        <Field label={say('Début', 'Start')}><input className="in mono" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label={say('Fin', 'End')}><input className="in mono" type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        <Field label={say('Charge (%)', 'Load (%)')}><Select className="in" value={load} onChange={(e) => setLoad(e.target.value)}>{[100, 80, 60, 50, 40, 25, 20].map((n) => <option key={n} value={n}>{n} %</option>)}</Select></Field>
        <Field label={say('Rôle', 'Role')}><input className="in" value={role} onChange={(e) => setRole(e.target.value)} /></Field>
      </div>
      <div className="actions" style={{ marginTop: 10 }}>
        <button className="btn" onClick={onClose}>{say('Fermer', 'Close')}</button>
        {/* [bumex-one] asks first: the assignment is deleted (2026-11-29) */}
        <button className="btn danger" onClick={() => { void confirmAsk({ title: say(`Retirer l'affectation de ${emp?.initials ?? ''} à ${eng?.code ?? ''} ?`, `Remove ${emp?.initials ?? ''}'s assignment to ${eng?.code ?? ''}?`), message: say(`${a.start} → ${a.end} · ${Math.round(a.load * 100)} %. L'affectation est supprimée du planning.`, `${a.start} → ${a.end} · ${Math.round(a.load * 100)} %. The assignment is deleted from the planning.`), confirm: say('Retirer', 'Remove'), danger: true }).then((ok) => { if (ok && apply((s) => removeAssignment(s, a.id), say('Affectation retirée', 'Assignment removed'))) onClose(); }); }}>{say('Retirer', 'Remove')}</button>
        <button className="btn primary" onClick={() => { if (apply((s) => updateAssignment(s, a.id, { start, end, load: (Number(load) || 100) / 100, role: role || undefined }), say('Affectation modifiée', 'Assignment updated'))) onClose(); }}>{say('Enregistrer', 'Save')}</button>
      </div>
      {/* [bumex-one] the deadline as people read it (dd/mm/yyyy) */}
      {eng && <div className="small muted" style={{ marginTop: 8 }}>Budget {eng.budgetHours} h · {say('réalisé', 'actual')} {eng.actualHours} h · {say('échéance', 'deadline')} {eng.deadline.startsWith('9999') ? '—' : eng.deadline.split('-').reverse().join('/')}</div>}
    </div>
  );
}

export function AvailabilityView({ entityId }: { entityId: Id }) {
  const { state } = useStore();
  const say = useSay();
  const [from, setFrom] = useState(state.today);
  const [to, setTo] = useState(addDays(state.today, 27));
  const rows = useMemo(() => availability(state, entityId, from, to), [state, entityId, from, to]);
  const cal = useMemo(() => planningCalendar(state, entityId, from, 1), [state, entityId, from]);
  return (
    <div className="cols">
      <div className="grow">
        <div className="card flush">
          <div style={{ display: 'flex', gap: 8, padding: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Field label={say('Du', 'From')}><input className="in mono" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label={say('Au', 'To')}><input className="in mono" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
            <span className="small muted" style={{ marginLeft: 'auto' }}>{rows.filter((r) => r.free).length} {say('libre(s)', 'free')} · {rows.filter((r) => !r.free && r.load <= 1).length} {say('partiellement ou totalement pris', 'partly or fully booked')} · {rows.filter((r) => r.load > 1.001).length} {say('en surcharge', 'overloaded')}</span>
          </div>
          <table>
            <thead><tr><th>{say('Collaborateur', 'Employee')}</th><th>{say('Fonction', 'Job title')}</th><th>{say('Service', 'Department')}</th><th className="num">{say('Charge moyenne', 'Average load')}</th><th className="num">{say('Jours occupés', 'Busy days')}</th><th>{say('Prochaine disponibilité', 'Next available')}</th><th>{say('Missions sur la période', 'Missions in the period')}</th></tr></thead>
            <tbody>{rows.map((r) => { const plan = cal.rows.find((x) => x.employee.id === r.employee.id); const missions = state.assignments.filter((a) => a.employeeId === r.employee.id && a.start <= to && a.end >= from).map((a) => state.engagements.find((e) => e.id === a.engagementId)?.code).filter(Boolean); return <tr key={r.employee.id}><td><b>{r.employee.initials}</b> {r.employee.firstName} {r.employee.lastName}</td><td>{r.employee.jobTitle}</td><td>{r.employee.department}</td><td className="num"><Chip kind={r.free ? 'good' : r.load > 1.001 ? 'crit' : r.load >= 0.8 ? 'warn' : 'dim'}>{Math.round(r.load * 100)} %</Chip></td><td className="num">{r.busyDays}</td><td>{plan?.nextFree ? <D iso={plan.nextFree} /> : '—'}</td><td className="small">{missions.join(', ') || <span className="muted">{say('libre', 'Free')}</span>}</td></tr>; })}</tbody>
          </table>
        </div>
      </div>
      <aside className="side">
        <div className="card">
          <h2>{say('Lecture', 'How to read this')}</h2>
          <div className="small">{say('La charge moyenne rapporte les jours affectés (pondérés par la charge) aux jours de la période. 0 % = libre pour toute la période ; au-delà de 100 % = chevauchement à arbitrer dans le planning.', 'The average load compares the assigned days (weighted by load) with the days in the period. 0% = free for the whole period; above 100% = an overlap to resolve in the planning.')}</div>
          <div className="small muted" style={{ marginTop: 8 }}>{say("Les collaborateurs viennent du module RH ; une sortie des effectifs les retire du planning sans effacer l'historique. Total heures budget des missions en cours : ", 'Employees come from the HR module; leaving the workforce removes them from the planning without erasing their history. Total budget hours of ongoing missions: ')}{fmt(cal.engagements.reduce((a, e) => a + e.engagement.budgetHours, 0), 0)} h.</div>
        </div>
      </aside>
    </div>
  );
}
