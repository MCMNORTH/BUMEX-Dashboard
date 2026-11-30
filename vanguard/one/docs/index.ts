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
  also?: string[]; // the room's other tabs it covers, for the header's "?" (articleFor; 2026-11-30)
  primary?: true; // the one the header's "?" opens where several describe the same room and tab (articleFor)
}

export const PARTS: DocPart[] = [
  { id: 'start', no: 0, fr: 'Prise en main', en: 'Getting started' },
  { id: 'day', no: 1, fr: 'Ma journée · Mon travail', en: 'My day · My work' },
  { id: 'tasks', no: 2, fr: 'Tâches', en: 'Tasks' },
  { id: 'time', no: 3, fr: 'Temps', en: 'Time' },
  { id: 'missions', no: 4, fr: 'Missions', en: 'Missions' },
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
  { id: 'start/screen', no: '0.1', fr: "L'écran de Vanguard", en: 'The Vanguard screen', room: 'overview', keywords: 'rail menu entité entity en-tête header exercice fiscal year langue language thème theme' },
  { id: 'start/search', no: '0.2', fr: 'Rechercher', en: 'Searching', keywords: 'recherche search ctrl+k trouver find' },
  { id: 'start/notifications', no: '0.3', fr: 'Notifications', en: 'Notifications', room: 'inbox', keywords: 'cloche bell boîte inbox e-mail mention' },
  { id: 'start/overview', no: '0.4', fr: "La vue d'ensemble de l'entité", en: "The entity's overview", room: 'overview', primary: true, keywords: 'tableau de bord dashboard équipe team tickets' },
  { id: 'start/alerts', no: '0.5', fr: "Alertes et chiffres de l'entité", en: "The entity's alerts and figures", room: 'overview', keywords: "voyants lamps chiffre d'affaires revenue résultat result créances receivables dettes payables trésorerie cash" },
  { id: 'start/phone', no: '0.6', fr: 'Sur téléphone et tablette', en: 'On a phone or a tablet', keywords: 'mobile téléphone phone tablette tablet' },
  { id: 'start/access', no: '0.7', fr: 'Rôles et modules : qui voit quoi', en: 'Roles and modules: who sees what', keywords: 'rôle role module accès access droits rights associé partner comptable accountant' },
  { id: 'start/deleting', no: '0.8', fr: 'Supprimer, et les demandes de suppression', en: 'Deleting, and deletion requests', room: 'settings', tab: 'deletions', keywords: 'supprimer delete suppression deletion demande request motif reason' },
  { id: 'start/test-floor', no: '0.9', fr: "L'entité de test", en: 'The test entity', keywords: 'test entité entity essai trial bac à sable sandbox' },
  // 1 My day · My work
  { id: 'day/myday', no: '1.1', fr: 'Ma journée', en: 'My day', room: 'myday', keywords: 'journée day tâches tasks valider sign off échéances deadlines missions à risque at risk' },
  { id: 'day/mywork', no: '1.2', fr: 'Mon travail', en: 'My work', room: 'mywork', keywords: 'travail work charge load mentions sous-tâches sub-tasks signalés reported mes missions' },
  // 2 Tasks
  { id: 'tasks/create', no: '2.1', fr: 'Créer des tickets', en: 'Creating tickets', room: 'tasks', keywords: 'ticket tâche task créer create assigné assignee rapporteur reporter estimation estimate' },
  { id: 'tasks/board', no: '2.2', fr: 'Le tableau', en: 'The board', room: 'tasks', primary: true, keywords: 'tableau board kanban colonne column carte card déplacer move motif reason estimation' },
  { id: 'tasks/list', no: '2.3', fr: 'La liste et les filtres', en: 'The list and filters', room: 'tasks', tab: 'list', keywords: 'liste list filtre filter grouper group trier sort recherche search' },
  { id: 'tasks/ticket', no: '2.4', fr: "La page d'un ticket", en: "A ticket's page", room: 'tasks', keywords: 'ticket description sous-tâche sub-task lien link pièce jointe attachment étiquette label mission' },
  { id: 'tasks/comments', no: '2.5', fr: 'Commentaires, mentions et historique', en: 'Comments, mentions and history', room: 'tasks', keywords: 'commentaire comment mention @ historique history activité activity e-mail outlook' },
  { id: 'tasks/menu', no: '2.6', fr: 'Le menu du clic droit', en: 'The right-click menu', room: 'tasks', keywords: 'clic droit right-click menu copier copy lien link clé key supprimer delete' },
  { id: 'tasks/workflow', no: '2.7', fr: 'Étapes et règles du tableau', en: "The board's stages and rules", room: 'tasks', tab: 'rules', keywords: 'statuts statuses règles rules étapes stages workflow transitions retour backward réouverture reopen' },
  // 3 Time
  { id: 'time/log', no: '3.1', fr: 'Saisir son temps', en: 'Logging time', room: 'time', keywords: 'temps time feuille timesheet saisir log heures hours favori favourite grille grid' },
  { id: 'time/send', no: '3.2', fr: 'Envoyer la semaine', en: 'Sending the week', room: 'time', keywords: 'envoyer send semaine week retournée returned corriger correct verrouillée locked' },
  { id: 'time/review', no: '3.3', fr: "Valider les feuilles de l'équipe", en: "Reviewing the team's timesheets", room: 'time', tab: 'team', keywords: 'valider approve retourner return relancer remind revue review équipe team export' },
  { id: 'time/calendar', no: '3.4', fr: 'Le calendrier des semaines', en: 'The weeks calendar', room: 'time', tab: 'calendar', keywords: 'calendrier calendar semaines weeks année year en attente pending' },
  // 4 Missions
  { id: 'missions/list', no: '4.1', fr: 'La liste des missions et créer une mission', en: 'The missions list and creating a mission', room: 'missions', tab: 'board', keywords: 'mission engagement nouvelle new créer create client responsable lead honoraires fee annulée cancelled' },
  { id: 'missions/page', no: '4.2', fr: "La page d'une mission", en: "A mission's page", room: 'missions', keywords: 'mission équipe team notes commentaires comments historique history réactiver reactivate supprimer delete' },
  { id: 'missions/week', no: '4.3', fr: 'La semaine', en: 'The week', room: 'missions', tab: 'week', keywords: 'semaine week échéance due replanifier reschedule charge load' },
  { id: 'missions/calendar', no: '4.4', fr: 'Le calendrier', en: 'The calendar', room: 'missions', tab: 'calendar', keywords: 'calendrier calendar mois month échéances deadlines jalons milestones contrats renouvellement' },
  { id: 'missions/milestones', no: '4.5', fr: 'Les jalons', en: 'Milestones', room: 'missions', tab: 'milestones', keywords: 'jalon milestone étape step atteint reached frise timeline roadmap' },
  { id: 'missions/planning', no: '4.6', fr: 'Le planning et les disponibilités', en: 'Planning and availability', room: 'missions', tab: 'planning', also: ['availability'], keywords: 'planning affectation assignment charge load disponibilité availability surcharge overload gantt' },
  { id: 'missions/billing', no: '4.7', fr: "La facturation et l'archivage du dossier", en: 'Billing and archiving the file', room: 'missions', tab: 'billing', keywords: 'facturation billing wip travaux en cours work in progress valeur acquise earned archiver archive dossier terminé' },
  // 5 Clients and contracts
  { id: 'clients/relations', no: '5.1', fr: 'Les relations clients', en: 'Client relationships', room: 'clients', tab: 'customers', module: 'clients', keywords: 'relation relationship client prospect compte client customer account ouvrir open crm' },
  { id: 'clients/page', no: '5.2', fr: "La page d'un client", en: "A client's page", room: 'clients', tab: 'customers', module: 'clients', keywords: 'client page fiche santé health missions contrats documents tickets archiver' },
  { id: 'clients/contracts', no: '5.3', fr: 'Les contrats', en: 'Contracts', room: 'clients', tab: 'contracts', module: 'clients', keywords: 'contrat contract lettre de mission renouvellement renewal expiré expired montant' },
  { id: 'clients/notes', no: '5.4', fr: 'Notes internes et commentaires', en: 'Internal notes and comments', room: 'clients', tab: 'customers', module: 'clients', keywords: 'note commentaire comment mention épingler pin visibilité visibility' },
  // 6 Sales and invoicing
  { id: 'sales/new', no: '6.1', fr: 'Créer une facture', en: 'Creating an invoice', room: 'clients', tab: 'new', module: 'clients', keywords: 'facture invoice tva vat wht retenue withholding devise currency taux rate numéro number' },
  { id: 'sales/lifecycle', no: '6.2', fr: 'Brouillon, validation, comptabilisation', en: 'Draft, validation, posting', room: 'clients', tab: 'invoices', module: 'clients', keywords: 'statut status brouillon draft valider validate comptabiliser post payée paid modifier edit supprimer delete' },
  { id: 'sales/print', no: '6.3', fr: 'Aperçu, impression et lien de la facture', en: 'Preview, printing and the invoice link', room: 'clients', tab: 'invoices', module: 'clients', keywords: 'pdf imprimer print qr lien link aperçu preview' },
  { id: 'sales/credit-notes', no: '6.4', fr: 'Les avoirs', en: 'Credit notes', room: 'clients', tab: 'credits', module: 'clients', keywords: 'avoir credit note annuler cancel corriger correct' },
  { id: 'sales/layout', no: '6.5', fr: 'Le modèle de facture', en: 'The invoice layout', room: 'clients', tab: 'letterhead', module: 'clients', keywords: 'en-tête letterhead logo adresse address capital' },
  { id: 'sales/customers', no: '6.6', fr: 'Les fiches clients', en: 'Customer records', room: 'clients', tab: 'customers', module: 'clients', keywords: 'client customer fiche record compte auxiliaire sub-ledger code régime regime' },
  { id: 'sales/aging', no: '6.7', fr: 'Balance âgée et relances', en: 'Aged receivables and reminders', room: 'clients', tab: 'aging', also: ['dunning'], module: 'clients', keywords: 'balance âgée aging relance reminder dunning retard overdue' },
  { id: 'sales/wht', no: '6.8', fr: 'La retenue à la source subie', en: 'Withholding tax suffered', room: 'clients', tab: 'withholding', module: 'clients', keywords: 'wht retenue withholding 7 % ras' },
  // 7 Receipts and matching
  { id: 'receipts/record', no: '7.1', fr: 'Enregistrer un encaissement', en: 'Recording a receipt', room: 'clients', tab: 'payments', module: 'clients', keywords: 'encaissement receipt paiement payment virement transfer lettrer letter' },
  { id: 'receipts/lettering', no: '7.2', fr: 'Lettrer plus tard, délettrer', en: 'Lettering later, unlettering', room: 'clients', tab: 'payments', module: 'clients', keywords: 'lettrage lettering délettrer unletter acompte advance' },
  { id: 'receipts/differences', no: '7.3', fr: 'Les écarts de règlement', en: 'Settlement differences', room: 'clients', tab: 'payments', module: 'clients', keywords: 'écart difference seuil threshold perte loss produit income trop-perçu overpayment 638 748' },
  // 8 Treasury
  { id: 'bank/accounts', no: '8.1', fr: 'Comptes bancaires et caisses', en: 'Bank accounts and cash desks', room: 'bank', tab: 'accounts', module: 'bank', keywords: 'banque bank caisse cash favori favorite iban rib bic solde balance seuil threshold' },
  { id: 'bank/import', no: '8.2', fr: 'Importer un relevé', en: 'Importing a statement', room: 'bank', tab: 'import', module: 'bank', keywords: 'relevé statement csv importer import doublons duplicates' },
  { id: 'bank/reconcile', no: '8.3', fr: 'Rapprocher le relevé', en: 'Reconciling the statement', room: 'bank', tab: 'recon', module: 'bank', keywords: 'rapprochement reconciliation proposition suggestion encaisser règles rules' },
  { id: 'bank/assign', no: '8.4', fr: 'Affecter une ligne à des comptes', en: 'Assigning a line to accounts', room: 'bank', tab: 'recon', module: 'bank', keywords: 'affecter assign répartir split tiers third party fournisseur supplier salarié employee' },
  { id: 'bank/transfers', no: '8.5', fr: 'Les virements internes', en: 'Internal transfers', room: 'bank', tab: 'recon', module: 'bank', keywords: 'virement transfer cession devise currency 580 caisse cash change fx commission' },
  { id: 'bank/rules', no: '8.6', fr: 'Les règles de libellé', en: 'Description rules', room: 'bank', tab: 'rules', module: 'bank', keywords: 'règle rule libellé description frais fees automatique' },
  { id: 'bank/suspense', no: '8.7', fr: "Compte d'attente et reclassement", en: 'Suspense and reclassification', room: 'bank', tab: 'recon', module: 'bank', keywords: 'attente suspense 488 reclasser reclassify' },
  { id: 'bank/undo', no: '8.8', fr: 'Dérapprocher, supprimer une ligne', en: 'Unmatching, deleting a line', room: 'bank', tab: 'recon', module: 'bank', keywords: 'dérapprocher unmatch supprimer delete extourne reversal' },
  { id: 'bank/forecast', no: '8.9', fr: 'La prévision de trésorerie', en: 'The cash forecast', room: 'bank', tab: 'forecast', module: 'bank', keywords: 'prévision forecast 13 semaines weeks' },
  { id: 'bank/loans', no: '8.10', fr: 'Les emprunts', en: 'Loans', room: 'bank', tab: 'loans', module: 'bank', keywords: 'emprunt loan échéancier schedule échéance instalment intérêts interest' },
  // 9 Suppliers
  { id: 'suppliers/records', no: '9.1', fr: 'Les fiches fournisseurs', en: 'Supplier records', room: 'suppliers', tab: 'suppliers', module: 'suppliers', keywords: 'fournisseur supplier fiche record compte auxiliaire retenue withholding' },
  { id: 'suppliers/new', no: '9.2', fr: 'Saisir une facture fournisseur', en: 'Entering a supplier invoice', room: 'suppliers', tab: 'new', module: 'suppliers', keywords: 'facture invoice achat purchase tva vat retenue withholding 3 % 15 %' },
  { id: 'suppliers/approval', no: '9.3', fr: 'Approuver ou rejeter une facture', en: 'Approving or rejecting an invoice', room: 'suppliers', tab: 'invoices', module: 'suppliers', keywords: 'approuver approve rejeter reject seuil threshold manager associé partner' },
  { id: 'suppliers/pay', no: '9.4', fr: 'Régler les fournisseurs', en: 'Paying suppliers', room: 'suppliers', tab: 'payments', also: ['payables'], module: 'suppliers', keywords: 'régler pay règlement payment à payer payables dettes' },
  // 10 Accounting
  { id: 'accounting/entry', no: '10.1', fr: 'Saisir une écriture', en: 'Entering a journal entry', room: 'accounting', tab: 'entry', module: 'accounting', keywords: 'écriture entry saisie od brouillon draft raccourcis shortcuts équilibrée balanced' },
  { id: 'accounting/journals', no: '10.2', fr: "Les journaux et l'extourne", en: 'Journals and reversals', room: 'accounting', tab: 'journals', module: 'accounting', keywords: 'journal extourner reverse annuler cancel écriture entry' },
  { id: 'accounting/ledger', no: '10.3', fr: 'Grand livre et balance', en: 'General ledger and trial balance', room: 'accounting', tab: 'tb', also: ['gl'], module: 'accounting', keywords: 'grand livre ledger balance trial export csv excel solde' },
  { id: 'accounting/chart', no: '10.4', fr: 'Le plan comptable', en: 'The chart of accounts', room: 'accounting', tab: 'coa', module: 'accounting', keywords: 'plan comptable chart compte account pcm syscohada cgnc excel import' },
  { id: 'accounting/setup', no: '10.5', fr: 'Journaux et comptes des tiers', en: 'Journals and third-party accounts', room: 'accounting', tab: 'setup', module: 'accounting', keywords: 'journal préfixe prefix auxiliaire subsidiary collectif control' },
  { id: 'accounting/rules', no: '10.6', fr: 'Règles de gestion et comptes de paramétrage', en: 'Management rules and account settings', room: 'accounting', tab: 'setup', module: 'accounting', keywords: 'seuil threshold préparateur preparer approuver approve paramétrage settings 580 637 638 748' },
  { id: 'accounting/closing', no: '10.7', fr: 'Exercices et périodes', en: 'Fiscal years and periods', room: 'accounting', tab: 'closing', module: 'accounting', keywords: 'exercice fiscal year période period clôture closing verrouiller lock douce soft' },
  { id: 'accounting/rates', no: '10.8', fr: 'Les taux de change', en: 'Exchange rates', room: 'settings', tab: 'rates', module: 'accounting', keywords: 'taux rate change exchange bcm devise currency import' },
  { id: 'accounting/revaluation', no: '10.9', fr: "La réévaluation de fin d'exercice", en: 'The year-end revaluation', room: 'accounting', tab: 'closing', module: 'accounting', keywords: 'réévaluation revaluation devise currency écart conversion translation 484 485 778 678' },
  { id: 'accounting/integrity', no: '10.10', fr: "L'intégrité des journaux", en: 'Journal integrity', room: 'accounting', tab: 'integrity', module: 'accounting', keywords: 'intégrité integrity hash chaîne chain sceau seal' },
  // 11 Fixed assets
  { id: 'assets/categories', no: '11.1', fr: "Les catégories d'immobilisations", en: 'Asset categories', room: 'assets', tab: 'categories', module: 'assets', keywords: 'catégorie category durée life linéaire straight-line dégressif declining terrain land' },
  { id: 'assets/new', no: '11.2', fr: 'Enregistrer une immobilisation', en: 'Recording a fixed asset', room: 'assets', tab: 'new', module: 'assets', keywords: 'immobilisation asset acquisition achat purchase série serial' },
  { id: 'assets/sheet', no: '11.3', fr: "Le registre et la fiche d'un bien", en: "The register and an asset's record", room: 'assets', tab: 'register', also: ['sheet'], module: 'assets', keywords: 'registre register fiche record vnc nbv cession disposal supprimer delete' },
  { id: 'assets/depreciation', no: '11.4', fr: "Les dotations de l'exercice", en: "The year's depreciation", room: 'assets', tab: 'yearend', module: 'assets', keywords: 'dotation depreciation amortissement 68 clôture year-end' },
  // 12 HR and payroll
  { id: 'hr/people', no: '12.1', fr: "Les personnes de l'entité", en: "The entity's people", room: 'hr', tab: 'people', keywords: 'personne person équipe team disponibilité availability charge load profil profile' },
  { id: 'hr/employees', no: '12.2', fr: 'Les fiches des collaborateurs', en: 'Employee records', room: 'hr', tab: 'employees', also: ['sheet'], module: 'hr', keywords: 'collaborateur employee fiche record salaire salary contrat contract matricule' },
  { id: 'hr/rules', no: '12.3', fr: 'Les règles de paie', en: 'Payroll rules', room: 'hr', tab: 'rules', module: 'hr', keywords: 'cnss cnam its barème brackets taux rates gta exonération exemption' },
  { id: 'hr/payroll', no: '12.4', fr: 'La paie du mois', en: "The month's payroll", room: 'hr', tab: 'payroll', module: 'hr', keywords: 'paie payroll salaire salary net comptabiliser post bulletin payslip' },
  { id: 'hr/statements', no: '12.5', fr: 'Effectifs et états de paie', en: 'Headcount and payroll statements', room: 'hr', tab: 'statements', also: ['headcount'], module: 'hr', keywords: 'effectif headcount état statement déclaration return cnss cnam its' },
  // 13 Tax
  { id: 'tax/summary', no: '13.1', fr: 'La synthèse TVA et WHT', en: 'The VAT and WHT summary', room: 'tax', tab: 'summary', module: 'tax', keywords: 'tva vat collectée output déductible input synthèse summary' },
  { id: 'tax/withholding', no: '13.2', fr: 'Les retenues et la déclaration', en: 'Withholdings and the return', room: 'tax', tab: 'withholding', module: 'tax', keywords: 'retenue withholding wht déclaration return trésor treasury 433' },
  { id: 'tax/notes', no: '13.3', fr: 'Les mentions des factures', en: 'Invoice notes', room: 'tax', tab: 'notes', module: 'tax', keywords: 'mention note légale legal facture invoice gta' },
  { id: 'tax/codes', no: '13.4', fr: 'Codes taxe et règles de TVA', en: 'Tax codes and VAT rules', room: 'tax', tab: 'codes', also: ['rules'], module: 'tax', keywords: 'code taxe tax code règle rule taux rate régime regime catégorie category' },
  // 14 Archives and documents
  { id: 'archives/rack', no: '14.1', fr: 'Archiver un dossier, le rayonnage', en: 'Archiving a file, the rack', room: 'archives', module: 'archives', keywords: 'archive rayonnage rack boîte box classeur binder conservation retention détruire destroy sortir retrieve' },
  { id: 'archives/documents', no: '14.2', fr: 'Les documents', en: 'Documents', room: 'archives', tab: 'documents', module: 'archives', keywords: 'document fichier file déposer upload pdf visibilité visibility télécharger download' },
  // 15 Reports and holding
  { id: 'reports/cards', no: '15.1', fr: 'Les cartes de pilotage', en: 'Management cards', room: 'reports', tab: 'finance', keywords: 'pilotage management carte card rapport report indicateur figure' },
  { id: 'reports/activity', no: '15.2', fr: "Les rapports d'activité", en: 'Activity reports', room: 'reports', tab: 'activity', keywords: "rapport report activité activity mission client période period pdf actionnaires shareholders" },
  { id: 'reports/archive', no: '15.3', fr: "L'archive financière", en: 'The finance archive', room: 'reports', tab: 'archive', keywords: 'archive financière finance factures invoices ht tva ttc lecture seule read-only' },
  { id: 'reports/holding', no: '15.4', fr: 'La holding : consolidé et intercompany', en: 'The holding: consolidated and intercompany', room: 'penthouse', module: 'penthouse', keywords: 'holding groupe group consolidé consolidated intercompany intercos élimination elimination entités entities' },
  // 16 Settings and administration
  { id: 'settings/general', no: '16.1', fr: 'Les paramètres généraux', en: 'General settings', room: 'settings', tab: 'general', keywords: 'paramètres settings langue language thème theme exercice fiscal year entité entity affichage display' },
  { id: 'settings/account', no: '16.2', fr: 'Mon compte', en: 'My account', room: 'settings', tab: 'account', primary: true, keywords: 'compte account profil profile photo mot de passe password notifications préférences preferences entité par défaut default entity' },
  { id: 'settings/mail', no: '16.3', fr: 'Les e-mails transformés en tickets', en: 'E-mails into tickets', room: 'settings', tab: 'account', keywords: 'e-mail mail outlook boîte mailbox ticket connecter connect déconnecter disconnect' },
  { id: 'settings/permissions', no: '16.4', fr: 'Les accès et les rôles', en: 'Access and roles', room: 'settings', tab: 'access', access: 'permissions', keywords: 'permissions accès access rôle role invitation invite utilisateur user module entité entity' },
  { id: 'settings/history', no: '16.5', fr: "L'historique", en: 'History', room: 'settings', tab: 'history', keywords: 'historique history audit journal log activité activity qui who quand when' },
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

// The detail pages (a tab "<kind>:<id>") and the article that describes them, whichever room shows them.
const DETAIL_ARTICLE: Record<string, string | ((room: Room) => string)> = {
  mission: 'missions/page',
  client: 'clients/page',
  contract: 'clients/contracts',
  ticket: 'tasks/ticket',
  person: (room) => (room === 'hr' ? 'hr/people' : 'start/overview'),
  board: 'tasks/board',
};

/**
 * The article the room header's "?" opens (one/PageRefresh.tsx, 2026-11-30) for a room and the tab it shows: the one
 * written for that room and tab (the `primary` one where several are), or that covers the tab (`also`); else the article
 * of a detail page (mission:…, client:…, contract:…, ticket:…, person:…, board:…); else the one of the tab's head
 * ("team:2026-11-23" → "team"); else the room's article without a tab. None for the documentation itself.
 */
export function articleFor(room: Room | null | undefined, tab: string | null | undefined, articles: readonly DocArticle[] = ARTICLES): DocArticle | null {
  if (!room || room === 'docs') return null;
  const inRoom = articles.filter((a) => a.room === room);
  const best = (list: DocArticle[]) => list.find((a) => a.primary) ?? list[0] ?? null;
  const forTab = (t: string) => best(inRoom.filter((a) => a.tab === t)) ?? best(inRoom.filter((a) => a.also?.includes(t)));
  if (tab) {
    const exact = forTab(tab);
    if (exact) return exact;
    const head = tab.split(':')[0];
    if (head !== tab) {
      const page = DETAIL_ARTICLE[head];
      const id = typeof page === 'function' ? page(room) : page;
      const detail = id ? articles.find((a) => a.id === id) : undefined;
      if (detail) return detail;
      const ofHead = forTab(head);
      if (ofHead) return ofHead;
    }
  }
  return best(inRoom.filter((a) => !a.tab));
}

/** Lower case, no accents: "Écritures" finds "ecritures". */
export const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
