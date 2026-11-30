// Settings › My account › « E-mails → tickets »: why an e-mail was left out, said in the person's language
// (lib/mail/rules.ts SkipReason; the log keeps "<code>" or "not_a_task: <Claude's French sentence>\n<its English one>",
// lib/mail/rules.ts verdictNote). 2026-11-30, the documentation's findings 57 and 58: an unknown code is never shown as
// it is, and Claude's sentence is the person's language's.

export type Say = (fr: string, en: string) => string;

const LABELS: Record<string, [string, string]> = {
  not_a_task: ['pas une tâche', 'not a task'],
  automatic: ['automatique', 'automatic'],
  newsletter: ['lettre d’information', 'newsletter'],
  calendar: ['invitation', 'invitation'],
  bounce: ['non distribué', 'bounce'],
  vanguard: ['e-mail de Vanguard', 'Vanguard e-mail'],
  empty: ['vide', 'empty'],
  not_direct: ['reçu par un groupe', 'sent to a group'],
  sender_limit: ['trop d’e-mails de cet expéditeur', 'too many from this sender'],
  ai_declined: ['non lu par Claude', 'declined by Claude'],
  no_floor: ['aucune entité', 'no entity'],
  deleted: ['supprimé', 'deleted'],
};

/** The reason's label: « pas une tâche », « automatique »…; any code it does not know: « ignoré » / "skipped". */
export function reasonLabel(reason: string | null | undefined, say: Say): string {
  const code = (reason ?? '').split(':')[0].trim();
  const label = LABELS[code];
  return label ? say(...label) : say('ignoré', 'skipped');
}

/** Claude's sentence after the code, in the person's language (a row of before 2026-11-30 has one sentence: as it is). */
export function reasonNote(reason: string | null | undefined, say: Say): string | undefined {
  if (!reason || !reason.includes(':')) return undefined;
  const lines = reason.slice(reason.indexOf(':') + 1).split('\n').map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return undefined;
  return lines.length > 1 ? say(lines[0], lines[1]) : lines[0];
}
