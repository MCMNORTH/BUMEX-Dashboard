import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { moveTicketStageAction } from '@/app/(app)/tickets/actions';
import { myDayAction, type MyDayData } from '@/lib/erp/vanguard/myday-actions';
import { useStore } from '../store';
import { Chip, D, Icon } from '../ui/common';
import { useSay } from './say';
import { ticketMenu } from './TicketMenu';
import { EstimateAsk } from './EstimateAsk';
import { LoadBar, hoursText } from './work-ui';
import { Loading, SkList } from './skeleton';
import { PageRefresh } from './PageRefresh';
import { useCached } from './cache';
import { POLICY } from './policies';
import { reload } from './Tasks';
import { canOpenMyWork, useOneRole } from './one-role';

// "My day": the home's panel (the building stays the home), with what BUMEX One's overview showed: my tickets, what
// waits for my sign-off, the missions at risk, the coming deadlines and the team's workload. "Mon travail" is a room
// of its own (vanguard/one/MyWork.tsx).

const PRIORITY: Record<string, [string, string]> = { low: ['Basse', 'Low'], medium: ['Moyenne', 'Medium'], high: ['Haute', 'High'], urgent: ['Urgente', 'Urgent'] };
const HEALTH: Record<string, [string, string, 'crit' | 'warn' | 'good']> = { delayed: ['En retard', 'Delayed', 'crit'], at_risk: ['À risque', 'At risk', 'crit'], warning: ['À surveiller', 'Watch', 'warn'], healthy: ['Sain', 'Healthy', 'good'] };
const REASON: Record<string, [string, string]> = { blocked: ['Bloqué', 'Blocked'], overdue: ['En retard', 'Overdue'], urgent: ['Urgent', 'Urgent'], unassigned: ['Sans responsable', 'Unassigned'] };

// the rail's entry, under the overview (ui/Sidebar.tsx)
export function MyDayButton() {
  const { ui, openRoom } = useStore();
  const say = useSay();
  const on = ui.room === 'myday';
  return (
    <button className={`sb-item ${on ? 'on' : ''}`} onClick={() => openRoom(on ? null : 'myday')} aria-label={say('Ma journée', 'My day')}>
      <Icon name="myday" filled={on} />
      <span className="lbl">{say('Ma journée', 'My day')}</span>
      <span className="tip">{say('Ma journée', 'My day')}</span>
    </button>
  );
}

export function MyDay({ initialTab }: { initialTab?: string | null }) {
  const { state, toast, openRoom } = useStore();
  const say = useSay();
  const router = useRouter();
  // My work is not a shareholder's (BUMEX One's my-work route: one-role.ts)
  const myWork = canOpenMyWork(useOneRole());
  // the old "Mon travail" tab (links, bookmarks) is a room of its own now
  useEffect(() => { if (initialTab === 'work' && myWork) openRoom('mywork'); }, [initialTab, openRoom, myWork]);
  // kept between visits; read again when the person's tickets, hours or sub-tasks move, or by ↻ (one/policies.ts)
  const day = useCached<MyDayData>(['myday'], () => myDayAction(), POLICY.myDay);
  const data = day.data ?? null;
  const [busy, setBusy] = useState<string | null>(null);
  const [estimating, setEstimating] = useState<string | null>(null); // a sign-off into a stage that forces an estimate (2026-11-02)


  const openTask = (id: string) => openRoom('tasks', `ticket:${id}`);
  const openMission = (projectId: string) => openRoom('missions', `mission:${projectId}`);
  const signOff = async (id: string, stageId: string, title: string, estimate?: number) => {
    setBusy(id);
    try {
      const result = await moveTicketStageAction(id, { stageId }, undefined, estimate);
      if (result.code === 'estimate_required') { setEstimating(id); return; }
      setEstimating(null);
      if (result.error) toast('error', result.error);
      else toast('ok', `${say('Validé', 'Signed off')} · ${title}`);
      const changedAt = Date.now();
      await reload(); // what the sign-off moved; My day is read again with it (once: that read is shared)
      await day.refresh(changedAt);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="sheet-head"><h1>{say('Ma journée', 'My day')}</h1>{myWork && <button className="btn sm" onClick={() => openRoom('mywork')}>{say('Mon travail', 'My work')} →</button>}<span className="small muted">{state.session.actorName}</span><PageRefresh /></div>
      <div className="sheet-body">
        {!data ? (day.error
          ? <div className="banner warn">{say('Ma journée est indisponible.', 'My day is unavailable.')} <button className="btn sm" onClick={() => void day.refresh()}>{say('Réessayer', 'Retry')}</button></div>
          : <Loading><SkList rows={5} /></Loading>) : (
          <>
            <div className="grid4">
              <div className="kpi"><div className="l">{say('Mes tâches ouvertes', 'My open tasks')}</div><div className="v">{data.myTickets.total}</div></div>
              <div className="kpi"><div className="l">{say('À valider', 'To sign off')}</div><div className="v" style={{ color: data.signOff.total ? 'var(--warn)' : undefined }}>{data.signOff.total}</div></div>
              <div className="kpi"><div className="l">{say('Missions à risque', 'Missions at risk')}</div><div className="v" style={{ color: data.kpis.atRiskProjects ? 'var(--crit)' : undefined }}>{data.kpis.atRiskProjects ?? '—'}</div></div>
              <div className="kpi"><div className="l">{say('Tâches à suivre', 'Tasks needing attention')}</div><div className="v">{data.kpis.attentionTickets ?? '—'}</div></div>
            </div>
            <div className="grid2">
              <div className="card flush">
                <table>
                  <thead><tr><th>{say('Mes tâches', 'My tasks')}</th><th>{say('Priorité', 'Priority')}</th><th>{say('Échéance', 'Due')}</th></tr></thead>
                  <tbody>
                    {data.myTickets.items.map((t) => (
                      <tr key={t.id} {...ticketMenu({ id: t.id, title: t.title })} className="click" onClick={() => openTask(t.id)}>
                        <td><b>{t.title}</b><div className="small muted">{t.projectName ?? '—'}{t.stageName ? ` · ${t.stageName}` : ''}</div></td>
                        <td><Chip kind={t.priority === 'urgent' || t.priority === 'high' ? 'warn' : 'dim'}>{say(...(PRIORITY[t.priority] ?? [t.priority, t.priority]))}</Chip></td>
                        <td>{t.dueDate ? <D iso={t.dueDate} /> : '—'}</td>
                      </tr>
                    ))}
                    {!data.myTickets.items.length && <tr><td colSpan={3} className="muted" style={{ padding: 14 }}>{say('Aucune tâche ouverte à votre nom.', 'No open task assigned to you.')}</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="card flush">
                <table>
                  <thead><tr><th>{say('À valider (vous êtes le demandeur)', 'To sign off (you reported them)')}</th><th></th></tr></thead>
                  <tbody>
                    {data.signOff.items.map((t) => (
                      <tr key={t.id} {...ticketMenu({ id: t.id, title: t.title })}>
                        <td className="click" onClick={() => openTask(t.id)}><b>{t.title}</b><div className="small muted">{t.projectName ?? '—'} · {t.assigneeName ?? '—'}</div></td>
                        <td>{estimating === t.id
                          ? <EstimateAsk compact name={t.completedStageName} busy={busy === t.id} onConfirm={(h) => void signOff(t.id, t.completedStageId, t.title, h)} onCancel={() => setEstimating(null)} say={say} />
                          : <div className="toolbar" style={{ justifyContent: 'flex-end' }}><button className="btn sm primary" disabled={busy === t.id} onClick={() => signOff(t.id, t.completedStageId, t.title)}>{say('Valider', 'Sign off')} · {t.completedStageName}</button></div>}</td>
                      </tr>
                    ))}
                    {!data.signOff.items.length && <tr><td colSpan={2} className="muted" style={{ padding: 14 }}>{say('Rien n\'attend votre validation.', 'Nothing waits for your sign-off.')}</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="card flush">
                <table>
                  <thead><tr><th>{say('Missions à surveiller', 'Missions to watch')}</th><th>{say('État', 'Health')}</th><th>{say('Échéance', 'Deadline')}</th></tr></thead>
                  <tbody>
                    {data.attentionProjects.map((p) => {
                      const h = HEALTH[p.health];
                      return (
                        <tr key={p.id} className="click" onClick={() => openMission(p.id)}>
                          <td><b>{p.name}</b><div className="small muted">{p.owner ?? '—'}</div></td>
                          <td>{h ? <Chip kind={h[2]}>{say(h[0], h[1])}</Chip> : p.health}</td>
                          <td>{p.endDate ? <D iso={p.endDate} /> : '—'}</td>
                        </tr>
                      );
                    })}
                    {!data.attentionProjects.length && <tr><td colSpan={3} className="muted" style={{ padding: 14 }}>{say('Aucune mission à risque.', 'No mission at risk.')}</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="card flush">
                <table>
                  <thead><tr><th>{say('Échéances · 14 jours', 'Deadlines · 14 days')}</th><th></th></tr></thead>
                  <tbody>
                    {data.upcoming.map((u) => (
                      <tr key={u.key} className="click" onClick={() => router.push(u.href)}>
                        <td><b>{u.title}</b><div className="small muted">{u.context ?? (u.kind === 'project' ? say('Mission', 'Mission') : say('Tâche', 'Task'))}</div></td>
                        <td className="mono"><D iso={u.date} /></td>
                      </tr>
                    ))}
                    {!data.upcoming.length && <tr><td colSpan={2} className="muted" style={{ padding: 14 }}>{say('Rien dans les 14 jours.', 'Nothing in the next 14 days.')}</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            {data.attentionTickets.length > 0 && (
              <div className="card flush">
                <table>
                  <thead><tr><th>{say('Tâches à suivre', 'Tasks needing attention')}</th><th>{say('Pourquoi', 'Why')}</th></tr></thead>
                  <tbody>{data.attentionTickets.map((t) => <tr key={t.id} {...ticketMenu({ id: t.id, title: t.title })} className="click" onClick={() => openTask(t.id)}><td><b>{t.title}</b><div className="small muted">{t.projectName ?? '—'}</div></td><td><Chip kind="warn">{say(...(REASON[t.reason] ?? [t.reason, t.reason]))}</Chip></td></tr>)}</tbody>
                </table>
              </div>
            )}
            {data.workload.length > 0 && (
              <div className="card flush">
                <table>
                  <thead><tr><th>{say("Charge de l'équipe", "Team's workload")}</th><th style={{ width: '32%' }}>{say('Cette semaine', 'This week')}</th><th className="num">{say('Tâches actives', 'Active tasks')}</th><th className="num">{say('En retard', 'Overdue')}</th></tr></thead>
                  <tbody>{data.workload.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.load ? <><LoadBar load={p.load} say={say} compact /><div className="small muted">{hoursText(p.load.weekHours, say)} / {hoursText(p.load.capacityHours, say)} · {p.load.percent} %</div></> : `${Math.round(p.utilization)} %`}</td><td className="num">{p.activeItems}</td><td className="num" style={{ color: p.overdueItems ? 'var(--crit)' : undefined }}>{p.overdueItems}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
