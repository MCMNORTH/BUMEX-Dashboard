import type { Room } from '../../i18n';

// The user documentation's map (asked on 2026-11-28; plan: ~85 articles in 17 parts, written part by part). An article is
// docs/user/<lang>/<id>.md (id = "<part>/<slug>"), in French and in English, its pictures docs/user/shots/<lang>/<shot>.webp
// (scripts/docs/shots.mjs takes them on fictional data). Both are served behind the sign-in (app/api/docs/[...path]).
// Only the articles written are listed here; vanguard/one/test/docs.test.ts checks each has its two files and its shots.

export interface DocPart { id: string; no: number; fr: string; en: string }

export interface DocArticle {
  id: string; // "<part>/<slug>"
  no: string; // "0.1"
  fr: string; // titles
  en: string;
  room?: Room; // "Ouvrir dans Vanguard": the page it describes
  tab?: string;
  module?: string; // shown to whoever may open that room on a floor they see (the floor lamps' rule)
  access?: 'permissions'; // the permissions article: to who changes access only
  keywords?: string; // more words for the search, in both languages
}

export const PARTS: DocPart[] = [
  { id: 'start', no: 0, fr: 'Prise en main', en: 'Getting started' },
  { id: 'day', no: 1, fr: 'Ma journée · Mon travail', en: 'My day · My work' },
  { id: 'tasks', no: 2, fr: 'Tâches', en: 'Tasks' },
  { id: 'time', no: 3, fr: 'Temps', en: 'Time' },
  { id: 'missions', no: 4, fr: 'Missions', en: 'Engagements' },
  { id: 'clients', no: 5, fr: 'Clients et contrats', en: 'Clients and contracts' },
  { id: 'sales', no: 6, fr: 'Ventes et facturation', en: 'Sales and invoicing' },
  { id: 'receipts', no: 7, fr: 'Encaissements et lettrage', en: 'Receipts and matching' },
  { id: 'bank', no: 8, fr: 'Trésorerie', en: 'Treasury' },
  { id: 'suppliers', no: 9, fr: 'Fournisseurs', en: 'Suppliers' },
  { id: 'accounting', no: 10, fr: 'Comptabilité', en: 'Accounting' },
  { id: 'assets', no: 11, fr: 'Immobilisations', en: 'Fixed assets' },
  { id: 'hr', no: 12, fr: 'RH et paie', en: 'HR and payroll' },
  { id: 'tax', no: 13, fr: 'Fiscalité', en: 'Tax' },
  { id: 'archives', no: 14, fr: 'Archives et documents', en: 'Archives and documents' },
  { id: 'reports', no: 15, fr: 'Rapports et holding', en: 'Reports and holding' },
  { id: 'settings', no: 16, fr: 'Paramètres et administration', en: 'Settings and administration' },
];

export const ARTICLES: DocArticle[] = [
  // 0 Getting started
  { id: 'start/screen', no: '0.1', fr: "L'écran de Vanguard", en: 'The Vanguard screen', room: 'overview', keywords: 'rail menu étage floor en-tête header exercice fiscal year langue language thème theme' },
  { id: 'start/search', no: '0.2', fr: 'Rechercher', en: 'Searching', keywords: 'recherche search ctrl+k trouver find' },
  { id: 'start/notifications', no: '0.3', fr: 'Notifications', en: 'Notifications', room: 'inbox', keywords: 'cloche bell boîte inbox e-mail mention' },
  { id: 'start/overview', no: '0.4', fr: "La vue d'ensemble de l'étage", en: "The floor's overview", room: 'overview', keywords: 'tableau de bord dashboard équipe team tickets' },
  { id: 'start/alerts', no: '0.5', fr: "Alertes et chiffres de l'étage", en: "The floor's alerts and figures", room: 'overview', keywords: "voyants lamps chiffre d'affaires revenue résultat result créances receivables dettes payables trésorerie cash" },
  { id: 'start/phone', no: '0.6', fr: 'Sur téléphone et tablette', en: 'On a phone or a tablet', keywords: 'mobile téléphone phone tablette tablet' },
  { id: 'start/access', no: '0.7', fr: 'Rôles et modules : qui voit quoi', en: 'Roles and modules: who sees what', keywords: 'rôle role module accès access droits rights associé partner comptable accountant' },
  { id: 'start/deleting', no: '0.8', fr: 'Supprimer, et les demandes de suppression', en: 'Deleting, and deletion requests', room: 'settings', tab: 'deletions', keywords: 'supprimer delete suppression deletion demande request motif reason' },
  { id: 'start/test-floor', no: '0.9', fr: "L'étage de test", en: 'The test floor', keywords: 'test sous-sol basement essai trial' },
];

/** The address of an article's text and of a picture (app/api/docs/[...path]/route.ts). */
export const articleUrl = (lang: 'fr' | 'en', id: string) => `/api/docs/${lang}/${id}.md`;
export const shotUrl = (lang: 'fr' | 'en', shot: string) => `/api/docs/shots/${lang}/${shot}.webp`;

/** What a reader may open: the rooms of the floors they see, whether they change access, whether they administer. */
export interface Reader { admin: boolean; managesAccess: boolean; canOpen: (room: string) => boolean }

/** Who sees an article (decided on 2026-11-28): the articles of their modules; those of no module to all; the
 *  permissions article to who changes access; everything to an administrator. */
export function mayRead(article: DocArticle, reader: Reader): boolean {
  if (reader.admin) return true;
  if (article.access === 'permissions') return reader.managesAccess;
  return !article.module || reader.canOpen(article.module);
}

/** A link's "tab" for an article: a detail page (it has a ":"), so the browser's Back goes back to the one before. */
export const docTab = (id: string) => `doc:${id}`;
export const articleOfTab = (tab: string | null | undefined): string | null => (tab ? (tab.startsWith('doc:') ? tab.slice(4) : tab) : null);

/** Lower case, no accents: "Écritures" finds "ecritures". */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
