import { useMemo, useRef, useState, type DragEvent } from 'react';
import { addDays, daysBetween, type Id, type Task } from '@bumex/domain';
import type { TaskTicket } from '@/lib/erp/vanguard/tickets';
import { updateTaskDueDateAction } from '@/app/(app)/planning/actions';
import { useStore } from '../store';
import { Chip, D } from '../ui/common';
import { reload } from './Tasks';
import { useSay } from './say';
import { ticketMenu } from './TicketMenu';
import { loadOf } from '@/lib/work/load';
import { hoursText } from './work-ui';
import { Select } from '../ui/Select';
import { useScreen } from './screen'; // [mobile]
import { useBackLayer } from './back'; // [mobile]
import { useModal } from './modal';
import { useDragScroll } from './drag-scroll';
import { cap } from './labels';

// The Missions room's "Semaine" tab: BUMEX One's weekly planning on the floor's tickets (lib/erp/vanguard/tickets.ts),
// day by day, with what is late, what has no date and each person's load. A task dropped on another day is
// rescheduled with BUMEX One's planning action, so its rules hold (employees move their own tickets only).

type TicketTask = Task & { ticket: TaskTicket };

const NO_DUE_DATE = '9999-12-31';
const TEAM_ROLES = ['admin', 'partner', 'raf', 'manager'];

function mondayOf(iso: string) {
  return addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
}

export function WeekView({ entityId }: { entityId: Id }) {
  const { state, ui, setUi, openRoom, toast } = useStore();
  const say = useSay();
  const me = state.session.userId;
  const [monday, setMonday] = useState(() => mondayOf(state.today));
  const [who, setWho] = useState<string>(TEAM_ROLES.includes(state.session.role) ? 'all' : me);
  const [dragged, setDragged] = useState<string | null>(null);
  const week = useRef<HTMLDivElement>(null);
  useDragScroll(week); // the mouse slides the week, as a finger does (drag-scroll.ts)
  const [busy, setBusy] = useState<string | null>(null);
  const { touch } = useScreen(); // [mobile]
  const [moving, setMoving] = useState<TicketTask | null>(null); // [mobile] the task being moved, on a touch screen

  const tasks = useMemo(() => state.tasks.filter((x) => x.entityId === entityId) as TicketTask[], [state.tasks, entityId]);
  const people = useMemo(() => {
    const names = new Map<string, string>();
    for (const x of tasks) if (x.ticket.assignee_id) names.set(x.ticket.assignee_id, x.assignee);
    return [...names].sort((a, b) => a[1].localeCompare(b[1]));
  }, [tasks]);
  const scoped = who === 'all' ? tasks : tasks.filter((x) => x.ticket.assignee_id === who);
  const open = scoped.filter((x) => x.status !== 'done');
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const inWeek = scoped.filter((x) => x.dueDate >= days[0] && x.dueDate <= days[6]);
  const overdue = open.filter((x) => x.dueDate < state.today).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const undated = open.filter((x) => x.dueDate === NO_DUE_DATE);
  const mission = (x: Task) => state.engagements.find((e) => e.id === x.engagementId);
  const locale = ui.lang === 'fr' ? 'fr-FR' : 'en-GB';
  const dayLabel = (iso: string) => cap(new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }));

  // each person's load on the floor (lib/work/load.ts): the hours assigned through their open tickets; their counts
  const load = people.map(([id, name]) => {
    const theirs = tasks.filter((x) => x.ticket.assignee_id === id && x.status !== 'done');
    const hours = loadOf(theirs.map((x) => ({ ...x.ticket, due_date: x.dueDate === NO_DUE_DATE ? null : x.dueDate })), { capacityHours: 0, today: state.today });
    return { id, name, open: theirs.length, week: theirs.filter((x) => x.dueDate >= days[0] && x.dueDate <= days[6]).length, late: theirs.filter((x) => x.dueDate < state.today).length, hours: hours.weekHours };
  }).sort((a, b) => b.hours - a.hours || b.open - a.open);
  const most = Math.max(1, ...load.map((p) => p.hours));

  const show = (x: Task) => {
    setUi({ focusTaskId: x.id });
    openRoom('tasks');
  };
  const reschedule = async (id: string, day: string | null) => {
    const task = tasks.find((x) => x.id === id);
    if (!task || (day ?? NO_DUE_DATE) === task.dueDate) return;
    setBusy(id);
    // on its new day at once (asked on 2026-11-22), back on its old one if the server refuses
    const undo = useStore.getState().patchTask(id, (t) => ({ ...t, dueDate: day ?? NO_DUE_DATE }));
    try {
      const result = await updateTaskDueDateAction(id, day);
      if (result.error) { undo(); toast('error', result.error); }
      else toast('ok', `${task.title} · ${day ? dayLabel(day) : say('sans échéance', 'no due date')}`);
      await reload();
    } catch {
      undo();
      toast('error', say("Serveur injoignable : la tâche n'a pas changé.", 'Server unreachable: the task did not change.'));
    } finally {
      setBusy(null);
    }
  };
  const drop = (day: string | null) => ({
    onDragOver: (e: DragEvent) => { if (dragged) e.preventDefault(); },
    onDrop: (e: DragEvent) => { e.preventDefault(); if (dragged) void reschedule(dragged, day); setDragged(null); },
  });

  const card = (x: TicketTask) => {
    const late = x.status !== 'done' && x.dueDate < state.today;
    return (
      <div
        key={x.id}
        {...ticketMenu({ id: x.id })}
        className={`desk ${late ? 'late' : ''} ${ui.focusTaskId === x.id ? 'focus' : ''}`}
        draggable={!touch && x.status !== 'done' && busy !== x.id}
        onDragStart={(e) => { setDragged(x.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.id); }} // [mobile] without data, Firefox never starts the drag
        onDragEnd={() => setDragged(null)}
        onClick={() => show(x)}
        style={{ cursor: 'pointer', opacity: x.status === 'done' || busy === x.id ? 0.55 : 1 }}
      >
        <b style={{ textDecoration: x.status === 'done' ? 'line-through' : undefined }}>{x.title}</b>
        <span className="muted">{mission(x)?.code ?? ''} · {x.assignee}</span>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {x.priority === 'high' && <Chip kind="crit">{say('Priorité haute', 'High priority')}</Chip>}
          {x.status === 'in_progress' && <Chip kind="dim">{say('En cours', 'In progress')}</Chip>}
          {late && <Chip kind="warn">{say('en retard', 'late')}</Chip>}
        </div>
        {touch && x.status !== 'done' && <button className="btn sm" style={{ alignSelf: 'flex-start' }} disabled={busy === x.id} onClick={(e) => { e.stopPropagation(); setMoving(x); }}>{say('Déplacer…', 'Move…')}</button>}{/* [mobile] no dragging on a touch screen */}
      </div>
    );
  };

  return (
    <>
      <div className="toolbar" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn sm" onClick={() => setMonday(addDays(monday, -7))} aria-label={say('Semaine précédente', 'Previous week')}>‹</button>
        <b style={{ minWidth: 190, textAlign: 'center' }}>{dayLabel(days[0])} – {dayLabel(days[6])}</b>
        <button className="btn sm" onClick={() => setMonday(addDays(monday, 7))} aria-label={say('Semaine suivante', 'Next week')}>›</button>
        {monday !== mondayOf(state.today) && <button className="btn sm" onClick={() => setMonday(mondayOf(state.today))}>{say('Cette semaine', 'This week')}</button>}
        <Select recent="people" className="in" style={{ marginLeft: 'auto', width: 220 }} value={who} onChange={(e) => setWho(e.target.value)} aria-label={say('Personne', 'Person')}>
          <option value="all">{say("Toute l'équipe", 'The whole team')}</option>
          <option value={me}>{say('Mes tâches', 'My tasks')}</option>
          {people.filter(([id]) => id !== me).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </Select>
      </div>

      <div className="grid4">
        <div className="kpi"><div className="l">{say('Prévues cette semaine', 'Due this week')}</div><div className="v">{inWeek.length}</div></div>
        <div className="kpi"><div className="l">{say("Pour aujourd'hui", 'Due today')}</div><div className="v">{open.filter((x) => x.dueDate === state.today).length}</div></div>
        <div className="kpi"><div className="l">{say('En retard', 'Overdue')}</div><div className="v" style={{ color: overdue.length ? 'var(--crit)' : undefined }}>{overdue.length}</div></div>
        <div className="kpi"><div className="l">{say('Sans échéance', 'No due date')}</div><div className="v">{undated.length}</div></div>
      </div>

      <div className="kanban wk-week" ref={week}>
        {days.map((day) => {
          const list = scoped.filter((x) => x.dueDate === day);
          return (
            <div className="col" key={day} {...drop(day)} style={{ minWidth: 120, ...(day === state.today ? { boxShadow: 'inset 0 0 0 2px var(--blue)' } : {}) }}>
              <h3>{dayLabel(day)} <span>{list.length}</span></h3>
              {list.map(card)}
            </div>
          );
        })}
        <div className="col" {...drop(null)} style={{ minWidth: 120 }}>
          <h3>{say('Sans échéance', 'No due date')} <span>{undated.length}</span></h3>
          {undated.map(card)}
        </div>
      </div>
      <p className="small muted" style={{ margin: 0 }}>{touch ? say('Touchez « Déplacer… » sur une tâche pour la replanifier.', 'Tap "Move…" on a task to reschedule it.') : say('Glissez une tâche sur un autre jour pour la replanifier.', 'Drag a task onto another day to reschedule it.')}</p>
      {moving && <MoveSheet task={moving} days={days} dayLabel={dayLabel} onPick={(day) => { setMoving(null); void reschedule(moving.id, day); }} onClose={() => setMoving(null)} />}

      <div className="grid2">
        <div className="card flush">
          <table>
            <thead><tr><th>{say('En retard', 'Overdue')} · {overdue.length}</th><th>{say('Mission', 'Mission')}</th><th>{say('Assignée à', 'Assignee')}</th><th>{say('Échéance', 'Due')}</th><th className="num">{say('Jours', 'Days')}</th></tr></thead>
            <tbody>
              {overdue.length ? overdue.map((x) => (
                <tr key={x.id} {...ticketMenu({ id: x.id })} onClick={() => show(x)} style={{ cursor: 'pointer' }}>
                  <td><b>{x.title}</b></td>
                  <td className="small">{mission(x)?.name ?? '—'}</td>
                  <td className="small">{x.assignee}</td>
                  <td><D iso={x.dueDate} /></td>
                  <td className="num" style={{ color: 'var(--crit)' }}>{daysBetween(x.dueDate, state.today)}</td>
                </tr>
              )) : <tr><td colSpan={5} className="muted">{say('Rien en retard.', 'Nothing overdue.')}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="card flush">
          <table>
            <thead><tr><th>{say('Charge', 'Load')}</th><th className="num">{say('Heures assignées', 'Assigned hours')}</th><th className="num">{say('Cette semaine', 'This week')}</th><th className="num">{say('En retard', 'Late')}</th><th className="num">{say('Ouvertes', 'Open')}</th><th style={{ width: '30%' }} /></tr></thead>
            <tbody>
              {load.length ? load.map((p) => (
                <tr key={p.id} className={who === p.id ? 'sel' : ''} onClick={() => setWho(who === p.id ? 'all' : p.id)} style={{ cursor: 'pointer' }}>
                  <td>{p.name}</td>
                  <td className="num">{hoursText(p.hours, say)}</td>
                  <td className="num">{p.week}</td>
                  <td className="num" style={{ color: p.late ? 'var(--crit)' : undefined }}>{p.late}</td>
                  <td className="num">{p.open}</td>
                  <td><div className="bar"><i style={{ width: `${(p.hours / most) * 100}%`, background: p.late ? 'var(--warn)' : 'var(--accent)' }} /></div></td>
                </tr>
              )) : <tr><td colSpan={6} className="muted">{say('Aucune tâche assignée dans cette entité.', 'No assigned task in this entity.')}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

// [mobile] On a touch screen a task is moved through this sheet (no dragging): one of the week's days, another date or
// no due date.
function MoveSheet({ task, days, dayLabel, onPick, onClose }: { task: TicketTask; days: string[]; dayLabel: (iso: string) => string; onPick: (day: string | null) => void; onClose: () => void }) {
  const say = useSay();
  const [other, setOther] = useState('');
  useBackLayer(true, onClose);
  const box = useRef<HTMLDivElement>(null);
  useModal(box, onClose); // Escape, Tab, the focus (modal.ts)
  return (
    <div className="modal-back" onClick={onClose}>
      <div ref={box} className="modal" role="dialog" aria-modal="true" aria-label={say('Déplacer', 'Move')} onClick={(e) => e.stopPropagation()}>
        <h2>{say('Déplacer', 'Move')} · {task.title}</h2>
        <div className="pill-list" style={{ margin: '14px 0' }}>
          {days.map((day) => <button key={day} className={`pill ${task.dueDate === day ? 'on' : ''}`} onClick={() => onPick(day)}>{dayLabel(day)}</button>)}
          <button className={`pill ${task.dueDate === NO_DUE_DATE ? 'on' : ''}`} onClick={() => onPick(null)}>{say('Sans échéance', 'No due date')}</button>
        </div>
        <div className="toolbar">
          <input className="in" type="date" value={other} onChange={(e) => setOther(e.target.value)} aria-label={say('Autre date', 'Another date')} style={{ flex: 1 }} />
          <button className="btn primary" disabled={!other} onClick={() => onPick(other)}>{say('Déplacer', 'Move')}</button>
        </div>
        <div className="actions" style={{ marginTop: 12 }}><button className="btn" onClick={onClose}>{say('Annuler', 'Cancel')}</button></div>
      </div>
    </div>
  );
}
