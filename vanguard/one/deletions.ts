// Settings › « Demandes de suppression » (vanguard/ui/panels/Settings.tsx Deletions), said for people (2026-11-30, the
// documentation's finding 45): a moment as « 29 nov. 2026, 10:05 » in the person's own time, never the stored
// "2026-11-29T09:05:00Z"; who decided by their name, never their id; the engine's own notes in the person's language.

export type Say = (fr: string, en: string) => string;

/** « 29 nov. 2026, 10:05 » / "29 Nov 2026, 10:05", in the browser's time zone; a date alone: « 29 nov. 2026 ». */
export function deletionWhen(iso: string | null | undefined, lang: 'fr' | 'en', timeZone?: string): string {
  if (!iso) return '';
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const d = new Date(dayOnly ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return '';
  const options: Intl.DateTimeFormatOptions = dayOnly
    ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
    : { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...(timeZone ? { timeZone } : {}) };
  return new Intl.DateTimeFormat(locale, options).format(d);
}

// the notes the engine writes itself (lib/erp/engine/security.ts, sales.ts), in French
const ENGINE_NOTES: Record<string, [string, string]> = {
  'supprimé directement': ['supprimé directement', 'deleted directly'],
  'délettrage': ['délettrage', 'unmatched'],
};

/** A decision's note: the engine's own in the person's language, a person's as they wrote it. */
export function decisionNote(note: string | null | undefined, say: Say): string {
  if (!note) return '';
  const known = ENGINE_NOTES[note.trim()];
  return known ? say(...known) : note;
}

/** Who decided: the name the server gave (lib/erp/vanguard/load.ts), the person themselves just now, else nothing (never an id). */
export function deciderName(d: { decidedBy?: string; decidedByName?: string }, me: { id: string; name: string }): string {
  if (!d.decidedBy) return '';
  if (d.decidedByName) return d.decidedByName;
  return d.decidedBy === me.id ? me.name : '';
}
