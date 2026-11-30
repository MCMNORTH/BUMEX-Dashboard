// The History tab's words (vanguard/one/History.tsx), apart so they are tested (audit of 2026-11-30, defects 68, 69,
// 70 and 73): who acted, said by name or as « Système »; a detail that is only an id shown as nothing; an activity the
// translation rules do not know said in French all the same; and where a line of BUMEX One's log opens, from the old
// address its log keeps (the redirects of next.config.ts).

import { activityText, type Say } from './labels';

/** How many lines the History shows, and how many each half reads (lib/erp/vanguard/load.ts readAuditLog,
 *  lib/erp/vanguard/history-actions.ts). */
export const HISTORY_SHOWN = 300;
export const HISTORY_ERP_READ = 500;
export const HISTORY_WORK_READ = 300;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// a person's sign-in id (Firebase: 28 letters and digits) or a UUID
const looksLikeId = (text: string) => UUID.test(text) || /^[A-Za-z0-9]{20,}$/.test(text);

/** Who acted: their name; a system session (the seeds, the server's own tasks: role "system") as « Système »; an id
 *  nobody is known by as « Personne inconnue ». `actor` is the log's (load.ts already put the known names). */
export function actorName(actor: string | null | undefined, role: string | null | undefined, names: ReadonlyMap<string, string>, say: Say): string {
  const system = say('Système', 'System');
  const who = (actor ?? '').trim();
  if ((role ?? '').toLowerCase() === 'system' || !who || who === 'system' || /-seed$/.test(who)) return system;
  const name = names.get(who);
  if (name) return name;
  return looksLikeId(who) ? say('Personne inconnue', 'Unknown person') : who;
}

/** A role as the History says it; a system session's in the person's language. */
export function isSystemRole(role: string | null | undefined): boolean {
  return (role ?? '').toLowerCase() === 'system';
}

/** A line's detail, an id alone shown as nothing. */
export function detailText(detail: string | null | undefined): string {
  const text = (detail ?? '').trim();
  return UUID.test(text) ? '' : text;
}

// the English verbs BUMEX One's log starts its sentences with, as French nouns
const VERBS: Record<string, string> = {
  created: 'Création', added: 'Ajout', updated: 'Modification', changed: 'Modification', edited: 'Modification', set: 'Réglage',
  deleted: 'Suppression', removed: 'Retrait', archived: 'Archivage', restored: 'Restauration', reopened: 'Réouverture',
  completed: 'Achèvement', closed: 'Clôture', moved: 'Déplacement', assigned: 'Attribution', unassigned: 'Attribution retirée',
  renamed: 'Renommage', uploaded: 'Dépôt', downloaded: 'Téléchargement', viewed: 'Consultation', sent: 'Envoi', submitted: 'Envoi',
  approved: 'Approbation', rejected: 'Refus', signed: 'Signature', marked: 'Marquage', logged: 'Saisie', commented: 'Commentaire',
  linked: 'Liaison', unlinked: 'Liaison retirée', invited: 'Invitation', joined: 'Arrivée', left: 'Départ', started: 'Démarrage',
  imported: 'Import', exported: 'Export', generated: 'Génération', converted: 'Conversion', duplicated: 'Copie', paid: 'Paiement',
};
const THINGS = /^(?:the |a |an )?(?:ticket|task|project|mission|client|contract|milestone|document|invoice|payment|transfer|note|comment|member|report|profile|user|team|time entry|entry)s?\b\s*/i;

/** A line of BUMEX One's log in the person's language. The rules of labels.ts first; a sentence they do not know is,
 *  in French, its verb as a noun (« Modification ») and the name it carries, never the English sentence. */
export function activitySentence(action: string, say: Say): string {
  const text = activityText(action, say);
  if (text !== action || say('fr', 'en') === 'en') return text;
  const m = /^([A-Za-z]+)\s*(.*)$/.exec(action.trim());
  const noun = m ? VERBS[m[1].toLowerCase()] : undefined;
  if (!noun) return 'Action enregistrée';
  const rest = m![2].replace(THINGS, '').trim();
  // what follows is a name (a capital, a digit, quotes), not more English
  return /^["«“'0-9A-ZÀ-Ý]/.test(rest) ? `${noun} : ${rest}` : noun;
}

export type Address = { room: string; tab: string | null };

/** Where an old BUMEX One address opens in Vanguard (next.config.ts redirects); null when it leads nowhere known. */
export function addressRoom(url: string | null | undefined): Address | null {
  if (!url) return null;
  let path: string;
  try {
    path = new URL(url, 'http://app.local').pathname;
  } catch {
    return null;
  }
  const p = path.replace(/\/+$/, '') || '/';
  const id = (re: RegExp) => re.exec(p)?.[1];
  let x: string | undefined;
  if ((x = id(/^\/projects\/([^/]+)\/workflow$/))) return { room: 'missions', tab: `mission:${x}:rules` };
  if ((x = id(/^\/projects\/([^/]+)$/))) return { room: 'missions', tab: `mission:${x}` };
  if ((x = id(/^\/tickets\/([^/]+)$/))) return { room: 'tasks', tab: `ticket:${x}` };
  if ((x = id(/^\/clients\/([^/]+)$/))) return { room: 'clients', tab: `client:${x}` };
  if ((x = id(/^\/contracts\/([^/]+)$/))) return { room: 'clients', tab: `contract:${x}` };
  if ((x = id(/^\/team\/([^/]+)$/))) return { room: 'hr', tab: `person:${x}` };
  if (/^\/finance(\/.*)?$/.test(p)) return { room: 'reports', tab: 'archive' };
  if (/^\/erp(\/.*)?$/.test(p)) return { room: 'accounting', tab: null };
  if (p === '/settings/users' || p === '/settings/roles') return { room: 'settings', tab: 'access' };
  if (/^\/settings(\/[^/]+)?$/.test(p)) return { room: 'settings', tab: 'account' };
  const fixed: Record<string, Address> = {
    '/overview': { room: 'myday', tab: null }, '/my-work': { room: 'mywork', tab: null }, '/projects': { room: 'missions', tab: null },
    '/tickets': { room: 'tasks', tab: null }, '/staffing': { room: 'missions', tab: 'planning' }, '/planning': { room: 'missions', tab: 'week' },
    '/calendar': { room: 'missions', tab: 'calendar' }, '/roadmap': { room: 'missions', tab: 'milestones' }, '/clients': { room: 'clients', tab: 'customers' },
    '/contracts': { room: 'clients', tab: 'contracts' }, '/team': { room: 'hr', tab: 'people' }, '/timesheet': { room: 'time', tab: null },
    '/documents': { room: 'archives', tab: 'documents' }, '/reports': { room: 'reports', tab: 'activity' }, '/activity': { room: 'settings', tab: 'history' },
    '/notifications': { room: 'inbox', tab: null },
  };
  return fixed[p] ?? null;
}
