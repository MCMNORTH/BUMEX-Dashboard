import { useMemo, useState } from 'react';
import { bumexOneHistoryAction, type BumexOneHistory } from '@/lib/erp/vanguard/history-actions';
import { useStore } from '../store';
import type { Room } from '../i18n';
import { Chip } from '../ui/common';
import { useSay } from './say';
import { Select } from '../ui/Select';
import { activityDetail, entityLabel, tableLabel, valueLabel } from './labels';
import { useCached } from './cache';
import { POLICY } from './policies';
import { stamp } from './moment';
import { pressable } from './press';
import { openLink } from './back';
import { roomOfLink } from './room-link';
import { roomClosed } from './room-access';
import { HISTORY_ERP_READ, HISTORY_SHOWN, HISTORY_WORK_READ, activitySentence, actorName, addressRoom, detailText, isSystemRole } from './history-rows';

// The one History (the Settings room's "Historique" tab): the ERP's audit log, which is in the state, and BUMEX One's
// activity log (projects, tickets, clients, contracts…), latest first, filtered together. Replaces the delivered
// History of ui/panels/Settings.tsx and BUMEX One's Activity page.
// 2026-11-30 (audit, defects 66–74): times in the person's own time, dd/mm/yyyy hh:mm; no row id; a system session
// as « Système »; a line of BUMEX One's log opens its screen in the app, from the keyboard too; the cut at 300 lines
// and an empty or unread BUMEX One half said.

type Row = { key: string; at: string; who: string; role?: string; source: 'erp' | 'one'; action: string; kind: 'I' | 'U' | 'D' | null; object: string; detail: string; entityId?: string | null; url?: string | null };
type Filtered = { rows: Row[]; total: number; erpRead: number };

export function History() {
  const { state, t, ui } = useStore();
  const say = useSay();
  const [q, setQ] = useState('');
  const [source, setSource] = useState<'' | 'erp' | 'one'>('');
  const [action, setAction] = useState<'' | 'I' | 'U' | 'D'>('');
  const [scope, setScope] = useState<'entity' | 'all'>('entity');
  // BUMEX One's activity log, kept between visits; read again when the work moves, or after a minute (one/policies.ts);
  // unreadable or not the person's, the ERP's log alone, and the page says why
  const log = useCached<BumexOneHistory>(['history'], () => bumexOneHistoryAction(), POLICY.history);
  const work: BumexOneHistory['status'] | 'loading' = log.data ? log.data.status : log.error ? 'failed' : 'loading';

  const A: Record<'I' | 'U' | 'D', [string, string, 'good' | 'warn' | 'crit']> = { I: ['Création', 'Created', 'good'], U: ['Modification', 'Changed', 'warn'], D: ['Suppression', 'Deleted', 'crit'] };
  const { rows, total, erpRead } = useMemo<Filtered>(() => {
    // said in the person's language (labels.ts): a person's name, not their id; the table's name, the log's sentence
    const names = new Map(state.users.map((u) => [u.id, u.name]));
    const erp: Row[] = state.auditLog.map((r, i) => ({ key: `erp-${i}`, at: r.at, who: actorName(r.actorId, r.role, names, say), role: r.role, source: 'erp', action: '', kind: r.action, object: tableLabel(r.table, say), detail: detailText(r.summary), entityId: r.entityId }));
    const one: Row[] = (log.data?.events ?? []).map((e) => ({ key: `one-${e.id}`, at: e.at, who: e.who || say('Système', 'System'), source: 'one', action: activitySentence(e.action, say), kind: null, object: entityLabel(e.entity, say), detail: detailText(activityDetail(e.metadata, say, e.entity)), url: e.url }));
    const s = q.trim().toLowerCase();
    const all = [...erp, ...one]
      .filter((r) => (!source || r.source === source)
        && (!action || r.kind === action)
        && (scope === 'all' || r.source === 'one' || !r.entityId || r.entityId === ui.entityId)
        && (!s || `${r.who} ${r.action} ${r.object} ${r.detail}`.toLowerCase().includes(s)))
      .sort((a, b) => (a.at < b.at ? 1 : -1));
    return { rows: all.slice(0, HISTORY_SHOWN), total: all.length, erpRead: erp.length };
  }, [state.auditLog, state.users, log.data, q, source, action, scope, ui.entityId, say]);

  // a line of BUMEX One's log opens its screen here (its old address's room: next.config.ts), as a link would
  // (components/vanguard/vanguard-shell.tsx), Back leading to the History
  const follow = (url: string) => {
    const address = addressRoom(url);
    if (!address) return;
    const link = roomOfLink(address.room, address.tab);
    let entityId = ui.entityId;
    if (link.projectId) entityId = state.engagements.find((e) => e.id === link.projectId || (e as { projectId?: string }).projectId === link.projectId)?.entityId ?? entityId;
    openLink(link.room as Room, link.tab, { entityId, list: !entityId || !roomClosed(state, entityId, link.room as Room) });
  };
  const roleText = (role?: string) => (!role ? '' : isSystemRole(role) ? say('Système', 'System') : t(role) !== role ? t(role) : valueLabel('role', role, say));
  const atCap = erpRead >= HISTORY_ERP_READ || (log.data?.events.length ?? 0) >= HISTORY_WORK_READ;

  return (
    <>
      <div className="actions" style={{ justifyContent: 'flex-start' }}>
        <input className="in" style={{ maxWidth: 320 }} placeholder={say("Filtrer l'historique…", 'Filter the history…')} aria-label={say("Filtrer l'historique", 'Filter the history')} value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="in" style={{ maxWidth: 190 }} value={source} onChange={(e) => setSource(e.target.value as '' | 'erp' | 'one')} aria-label={say('Origine', 'Source')}>
          <option value="">{say('Tout', 'Everything')}</option>
          <option value="erp">{say('ERP · comptabilité, gestion', 'ERP · accounting, management')}</option>
          <option value="one">{say('Travail · projets, tickets, clients', 'Work · projects, tickets, clients')}</option>
        </Select>
        <Select className="in" style={{ maxWidth: 170 }} value={action} onChange={(e) => setAction(e.target.value as '' | 'I' | 'U' | 'D')} aria-label={say('Action', 'Action')}>
          <option value="">{say('Toutes les actions', 'Every action')}</option>
          <option value="I">{say('Créations', 'Creations')}</option>
          <option value="U">{say('Modifications · validations', 'Changes · validations')}</option>
          <option value="D">{say('Suppressions', 'Deletions')}</option>
        </Select>
        <Select className="in" style={{ maxWidth: 160 }} value={scope} onChange={(e) => setScope(e.target.value as 'entity' | 'all')} aria-label={say('Périmètre', 'Scope')}>
          <option value="entity">{say('Entité courante', 'Current entity')}</option>
          <option value="all">{say('Tout le groupe', 'The whole group')}</option>
        </Select>
        <span className="small muted">
          {total > rows.length
            ? say(`${rows.length} lignes les plus récentes sur ${total} : affinez les filtres pour voir les autres`, `The ${rows.length} latest rows of ${total}: narrow the filters to see the others`)
            : say(`${rows.length} ligne${rows.length > 1 ? 's' : ''}`, `${rows.length} row${rows.length === 1 ? '' : 's'}`)}
          {work === 'loading' ? ` · ${say('chargement du travail…', 'loading the work…')}` : ''}
        </span>
      </div>
      {/* the BUMEX One half, when it is not there: why */}
      {work === 'not_allowed' && source !== 'erp' && <div className="banner info small" role="note">{say('Le journal du travail (missions, tickets, clients, contrats) est réservé aux administrateurs : seules les lignes ERP sont affichées.', 'The work log (missions, tickets, clients, contracts) is for administrators only: only the ERP rows are shown.')}</div>}
      {work === 'failed' && source !== 'erp' && <div className="banner warn small" role="alert">{say("Le journal du travail n'a pas pu être lu : seules les lignes ERP sont affichées.", 'The work log could not be read: only the ERP rows are shown.')} <button className="btn sm" onClick={() => void log.refresh()}>{say('Réessayer', 'Try again')}</button></div>}
      {atCap && <div className="small muted">{say(`L'historique lit les ${HISTORY_ERP_READ} dernières lignes ERP et les ${HISTORY_WORK_READ} derniers événements du travail ; les plus anciens n'y sont pas.`, `The history reads the latest ${HISTORY_ERP_READ} ERP rows and the latest ${HISTORY_WORK_READ} work events; older ones are not in it.`)}</div>}
      <div className="card flush">
        <table>
          <thead><tr><th>{say('Quand', 'When')}</th><th>{say('Qui', 'Who')}</th><th>{t('role')}</th><th>Action</th><th>{say('Objet', 'Object')}</th><th>{say('Détail', 'Detail')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} {...(r.url && addressRoom(r.url) ? { className: 'click', title: say('Ouvrir', 'Open'), ...pressable(() => follow(r.url!)) } : {})}>
                <td className="small mono" style={{ whiteSpace: 'nowrap' }}>{stamp(r.at)}</td>
                <td>{r.who}</td>
                <td className="small">{roleText(r.role)}</td>
                <td>{r.kind ? <Chip kind={A[r.kind][2]}>{say(A[r.kind][0], A[r.kind][1])}</Chip> : <span className="small">{r.action}</span>}</td>
                <td className="small">{r.source === 'one' ? <Chip kind="dim">{r.object}</Chip> : r.object}</td>
                <td className="small">{r.detail || <span className="muted">—</span>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="muted small">{say('Rien dans l’historique pour ces filtres.', 'Nothing in the history for these filters.')}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
