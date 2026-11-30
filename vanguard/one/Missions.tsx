import { useState } from 'react';
import type { Engagement, Id } from '@bumex/domain';
import { missionDetailsAction, missionOptionsAction, saveMissionAction, type MissionInput, type MissionOptions } from '@/lib/erp/vanguard/mission-actions';
import type { VanguardData } from '@/lib/erp/vanguard/run';
import { useStore } from '../store';
import { Field, Icon } from '../ui/common';
import { useSay } from './say';
import type { Say } from './ticket-history';
import { Avatar, Dialog, type Tone } from './work-ui';
import { Select } from '../ui/Select';
import { Loading, SkForm } from './skeleton';
import { invalidate, useCached } from './cache';
import { POLICY, withTag } from './policies';

// BUMEX One's projects are Vanguard's missions: created and edited here, in the Missions room (ui/panels/Other.tsx).
// Their list is vanguard/one/MissionList.tsx, their page vanguard/one/Mission.tsx (BUMEX One's project page), their
// board the Tasks room's "Tableau" tab (vanguard/one/Board.tsx).

/** A mission as the state holds it (lib/erp/vanguard/tables.ts): the engine's engagement and what its list shows; a
 *  cancelled one, read apart (mission-actions.ts cancelledMissionsAction), is the same record with its status. */
export type Mission = Omit<Engagement, 'status'> & {
  status: Engagement['status'] | 'cancelled';
  projectId?: string;
  ownerId?: string | null;
  ownerName?: string | null;
  priority?: string | null;
  projectKind?: string | null;
  progress?: number | null;
  team?: string[];
};

export const KINDS: [MissionInput['project_kind'], string, string][] = [
  ['client_mission', 'Mission client', 'Client mission'],
  ['institutional_partnership', 'Partenariat institutionnel', 'Institutional partnership'],
  ['internal_product', 'Produit interne', 'Internal product'],
  ['internal_tool', 'Outil interne', 'Internal tool'],
];
export const STATUSES: [MissionInput['status'], string, string][] = [
  ['draft', 'Planifiée', 'Planned'],
  ['active', 'En cours', 'Active'],
  ['on_hold', 'En pause', 'On hold'],
  ['completed', 'Terminée', 'Completed'],
  ['cancelled', 'Annulée', 'Cancelled'],
];
export const PRIORITIES: [MissionInput['priority'], string, string][] = [
  ['', '—', '—'],
  ['low', 'Basse', 'Low'],
  ['medium', 'Moyenne', 'Medium'],
  ['high', 'Haute', 'High'],
  ['critical', 'Critique', 'Critical'],
];

// the state's statuses (erp.engagement_status: planned, active, on_hold, completed) as the list groups them
export const MISSION_STATUS: Record<string, [string, string, Tone]> = {
  active: ['En cours', 'Active', 'in_progress'],
  planned: ['Planifiée', 'Planned', 'todo'],
  draft: ['Planifiée', 'Planned', 'todo'],
  on_hold: ['En pause', 'On hold', 'review'],
  completed: ['Terminée', 'Completed', 'done'],
  cancelled: ['Annulée', 'Cancelled', 'archived'],
};
export const missionStatus = (status: string, say: Say): [string, Tone] => {
  const s = MISSION_STATUS[status] ?? [status, status, 'plain' as Tone];
  return [say(s[0], s[1]), s[2]];
};
/** The ticket icons' scale: a critical mission is drawn as an urgent ticket. */
export const missionPriority = (p: string | null | undefined) => (p === 'critical' ? 'urgent' : p || null);
export const kindLabel = (kind: string | null | undefined, say: Say) => {
  const found = KINDS.find(([k]) => k === kind);
  return found ? say(found[1], found[2]) : kind ?? '';
};

/** A mission without a deadline (lib/erp/vanguard/tables.ts): never late. */
export const NO_DEADLINE = '9999-12-31';
export const hasDeadline = (deadline: string | null | undefined): deadline is string => Boolean(deadline) && !deadline!.startsWith(NO_DEADLINE);

/** Days until the deadline: "dans 12 j", "aujourd'hui", "3 j de retard". */
export function dueIn(deadline: string | null | undefined, today: string, say: Say): { text: string; late: boolean; soon: boolean } | null {
  if (!hasDeadline(deadline)) return null;
  const days = Math.round((Date.parse(`${deadline.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days < 0) return { text: say(`${-days} j de retard`, `${-days} d late`), late: true, soon: false };
  if (days === 0) return { text: say("aujourd'hui", 'today'), late: false, soon: true };
  return { text: say(`dans ${days} j`, `in ${days} d`), late: false, soon: days <= 7 };
}

/** The team picker's groups: the mission's own entity first, then every other one, then people without one. */
export function teamGroups(people: MissionOptions['people'], say: Say): [string, MissionOptions['people']][] {
  const here = people.filter((p) => p.here);
  const others = new Map<string, MissionOptions['people']>();
  for (const p of people.filter((x) => !x.here)) {
    const key = p.entity ?? say('Sans entité', 'No entity');
    others.set(key, [...(others.get(key) ?? []), p]);
  }
  const first: [string, MissionOptions['people']][] = here.length ? [[`${here[0].entity ?? ''} · ${say('entité de la mission', "the mission's entity")}`, here]] : [];
  return [...first, ...[...others.entries()].sort((a, b) => a[0].localeCompare(b[0]))];
}

// partners, the finance lead and the administrator create missions; managers too, for missions they lead
export function canEditMissions(role: string) {
  return ['admin', 'partner', 'raf', 'manager'].includes(role);
}

/** The mission's form, over the page: a new mission (projectId null) or this one. */
export function MissionForm({ entityId, projectId, onClose }: { entityId: Id; projectId: string | null; onClose: (saved?: string) => void }) {
  const { state, toast, hydrate } = useStore();
  const say = useSay();
  // the form's lists (people, clients) and the mission as saved, kept between forms (one/policies.ts)
  const options = useCached<MissionOptions>(['mission-options', entityId], () => missionOptionsAction(entityId), POLICY.missionOptions).data ?? null;
  const details = useCached<Omit<MissionInput, 'entity_id'> | null>(projectId ? ['mission-details', projectId] : null, () => missionDetailsAction(projectId!), withTag(POLICY.missionDetails, `project:${projectId}`));
  const [v, setV] = useState<Omit<MissionInput, 'entity_id'> | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<MissionInput>) => setV((x) => (x ? { ...x, ...patch } : x));
  // the fields filled once, when both are read: a later read leaves what the person is typing alone
  if (!v && options && (!projectId || details.data !== undefined)) {
    setV(details.data ?? {
      name: '', client_id: '', description: '', owner_id: options.me, status: 'active', start_date: '', end_date: '', budget_amount: '', priority: 'medium',
      project_kind: 'client_mission', manual_progress: '', member_ids: [], fee_type: 'fixed', budget_hours: '',
    });
  }

  const title = projectId ? `${say('Modifier', 'Edit')} · ${v?.name ?? ''}` : say('Nouvelle mission', 'New mission');
  if (!options || !v) return <Dialog title={title} onClose={() => onClose()} wide><Loading><SkForm fields={8} cols={2} /></Loading></Dialog>;
  const internal = v.project_kind === 'internal_product' || v.project_kind === 'internal_tool';
  const nameOf = (id: string) => options.people.find((p) => p.id === id)?.name ?? id;
  // a member of another entity: their entity beside their name (they work on this mission from there)
  const outside = (id: string) => { const p = options.people.find((x) => x.id === id); return p && !p.here ? p.entity ?? say('sans entité', 'no entity') : null; };
  const save = async () => {
    setBusy(true);
    try {
      const result = await saveMissionAction({ ...v, entity_id: entityId, client_id: internal ? '' : v.client_id });
      if (!result.ok) { toast('error', result.error); return; }
      if (result.state) hydrate(result as VanguardData);
      // the mission's pages and form, its members' and the lists that name it read again (the state came with the save)
      invalidate(['engagement', 'person', ...(result.projectId ? [`project:${result.projectId}`] : []), ...(projectId ? [`project:${projectId}`] : [])]);
      toast('ok', projectId ? say('Mission mise à jour', 'Mission updated') : say('Mission créée', 'Mission created'));
      onClose(result.projectId);
    } catch {
      toast('error', say('Serveur injoignable : la mission n\'est pas enregistrée.', 'Server unreachable: the mission was not saved.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} onClose={() => onClose()} wide>
      <div className="ms-form">
        <Field label={say('Nom de la mission', 'Mission name')}><input className="in ms-form-name" autoFocus value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="Audit légal 2026" /></Field>
        <div className="ms-form-grid">
          <Field label="Type"><Select className="in" value={v.project_kind} onChange={(e) => set({ project_kind: e.target.value as MissionInput['project_kind'] })}>{KINDS.map(([k, fr, en]) => <option key={k} value={k}>{say(fr, en)}</option>)}</Select></Field>
          <Field label="Client"><Select recent="clients" className="in" value={internal ? '' : v.client_id} disabled={internal} onChange={(e) => set({ client_id: e.target.value })}><option value="">{internal ? say('Sans client (interne)', 'No client (internal)') : say('— choisir —', '— choose —')}</option>{options.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label={say('Responsable', 'Lead')}><Select recent="people" className="in" value={v.owner_id} onChange={(e) => set({ owner_id: e.target.value })}>{options.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          <Field label={say('Statut', 'Status')}><Select className="in" value={v.status} onChange={(e) => set({ status: e.target.value as MissionInput['status'] })}>{STATUSES.map(([k, fr, en]) => <option key={k} value={k}>{say(fr, en)}</option>)}</Select></Field>
          <Field label={say('Priorité', 'Priority')}><Select className="in" value={v.priority} onChange={(e) => set({ priority: e.target.value as MissionInput['priority'] })}>{PRIORITIES.map(([k, fr, en]) => <option key={k} value={k}>{say(fr, en)}</option>)}</Select></Field>
          <Field label={say('Avancement (%) sans tickets', 'Progress (%) without tickets')}><input className="in num" value={v.manual_progress} onChange={(e) => set({ manual_progress: e.target.value })} placeholder={say("sinon, d'après les tickets", 'else, from the tickets')} title={say("Compte seulement tant que la mission n'a aucun ticket : ensuite, l'avancement est la part de tickets terminés.", 'Counts only while the mission has no ticket: then the progress is the share of tickets done.')} /></Field>
        </div>
        {/* a manager leads the missions they create and edit (mission-actions.ts): said before they save */}
        {state.session.role === 'manager' && v.owner_id !== options.me && (
          <div className="banner warn small ms-form-note">{say('En tant que manager, vous ne pouvez être que le responsable de vos missions : un associé, le RAF ou l’administrateur peut confier la mission à quelqu’un d’autre.', 'As a manager, you can only be the lead of your missions: a partner, the finance manager or the administrator can hand the mission to someone else.')}</div>
        )}
        <h3 className="ms-form-h">{say('Dates et budget', 'Dates and budget')}</h3>
        <div className="ms-form-grid">
          <Field label={say('Début', 'Start')}><input className="in mono" type="date" value={v.start_date} onChange={(e) => set({ start_date: e.target.value })} /></Field>
          <Field label={say('Échéance', 'Deadline')}><input className="in mono" type="date" value={v.end_date} onChange={(e) => set({ end_date: e.target.value })} /></Field>
          <Field label={say('Facturation', 'Billing')}><Select className="in" value={v.fee_type} onChange={(e) => set({ fee_type: e.target.value as MissionInput['fee_type'] })}><option value="fixed">{say('Forfait', 'Fixed fee')}</option><option value="time">{say('Temps passé', 'Time spent')}</option></Select></Field>
          <Field label={say('Honoraires', 'Fee')}><input className="in num" value={v.budget_amount} onChange={(e) => set({ budget_amount: e.target.value })} placeholder="0" /></Field>
          <Field label={say("Budget d'heures", 'Hours budget')}><input className="in num" value={v.budget_hours} onChange={(e) => set({ budget_hours: e.target.value })} placeholder="0" /></Field>
        </div>
        <Field label="Description"><textarea className="in" rows={3} value={v.description} onChange={(e) => set({ description: e.target.value })} placeholder={say('Objet, périmètre, livrables…', 'Purpose, scope, deliverables…')} /></Field>
        <h3 className="ms-form-h">{say('Équipe', 'Team')} · {v.member_ids.length}</h3>
        <div className="ms-team">
          {v.member_ids.map((id) => (
            <span key={id} className="ms-member"><Avatar name={nameOf(id)} size={20} /> {nameOf(id)}{outside(id) && <span className="ms-member-floor">{outside(id)}</span>}
              <button type="button" onClick={() => set({ member_ids: v.member_ids.filter((m) => m !== id) })} aria-label={say(`Retirer ${nameOf(id)}`, `Remove ${nameOf(id)}`)}>×</button>
            </span>
          ))}
          <Select className="in ms-team-add" value="" onChange={(e) => e.target.value && set({ member_ids: [...v.member_ids, e.target.value] })} aria-label={say('Ajouter quelqu’un', 'Add someone')}>
            <option value="">{say('+ Ajouter quelqu’un…', '+ Add someone…')}</option>
            {teamGroups(options.people.filter((p) => !v.member_ids.includes(p.id)), say).map(([group, people]) => (
              <optgroup key={group} label={group}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
            ))}
          </Select>
        </div>
      </div>
      <div className="actions">
        <button className="btn" onClick={() => onClose()} disabled={busy}>{say('Annuler', 'Cancel')}</button>
        <button className="btn primary" onClick={save} disabled={busy || !v.name.trim()}>{busy ? say('Enregistrement…', 'Saving…') : projectId ? say('Enregistrer', 'Save') : <><Icon name="plus" size={13} /> {say('Créer la mission', 'Create the mission')}</>}</button>
      </div>
    </Dialog>
  );
}
