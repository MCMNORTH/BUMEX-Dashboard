// The documentation's office (scripts/docs/shots.mjs), on top of the smoke test's (scripts/smoke/seed.mjs: its people
// sign in; the administrator the pictures are taken as, the smoke's mohamed.cheikh, is shown as El Havedh Mohamed Saleh): BUMEX Advisory, a floor of its own with a
// fictional team, clients, missions, tickets and hours (written as the smoke seed writes them, by the database's
// superuser), and books kept through the app's own engine calls as a person makes them (the server action that saves
// every change of Vanguard): the chart, the fiscal year, a bank account and a cash desk, customers, invoices in every
// state, a receipt, a statement to reconcile, a supplier invoice to approve, a draft entry. Nothing here is real.

import { seedWork } from "./work.mjs";
import { seedRelations } from "./relations.mjs";
import { seedAdmin } from "./admin.mjs";

const ME = "mohamed.cheikh"; // an administrator: every module, every floor
export const ADMIN_NAME = "El Havedh Mohamed Saleh"; // how the pictures show them
const n = (k) => `00000000-0000-4000-9000-${String(k).padStart(12, "0")}`; // the docs' own ids (the smoke's are 8000)

export const OFFICE = {
  code: "bumex_advisory",
  people: {
    aissata: n(1), // associée, the floor's manager
    brahim: n(2),
    coumba: n(3),
    yacoub: n(4),
  },
  clients: { atlas: n(11), oasis: n(12), sahel: n(13) },
  missions: { diag: n(21), valuation: n(22), tax: n(23) },
  tickets: { t1: n(31), t2: n(32), t3: n(33), t4: n(34), t5: n(35), t6: n(36), t7: n(37), t8: n(38) },
};
const P = OFFICE.people;
const C = OFFICE.clients;
const M = OFFICE.missions;
const T = OFFICE.tickets;

export async function seedOffice({ act, db, today = "2026-11-28" }) {
  const q = (sql, params = []) => db.query(sql, params);
  const one = async (sql, params = []) => (await q(sql, params)).rows[0];
  const id = async (sql, params) => {
    const row = await one(sql, params);
    if (!row) throw new Error(`docs office: nothing for ${sql} ${JSON.stringify(params)}`);
    return row.id;
  };
  // one engine call, saved as Vanguard saves it (lib/erp/vanguard/run.ts)
  const change = async (name, ...args) => {
    const r = await act(ME, "runVanguardChangeAction", { args: [{ calls: [{ name, input: 0, args, ids: [] }], result: 1 }] });
    if (!r?.ok) throw new Error(`docs office: ${name} refused — ${r?.error ?? JSON.stringify(r).slice(0, 400)}`);
    return r.state;
  };

  const E = await id("select id from erp.entity where code = $1", [OFFICE.code]);
  // the administrator opens on this floor; the smoke's clients get names nobody owns
  // the pictures' administrator bears the name asked for (2026-11-28)
  await q("update work.person set full_name = $1 where email = 'mohamed.cheikh@bumex.mr'", [ADMIN_NAME]);
  // the smoke's placeholder names read as people in the pictures (Settings › Permissions, the people lists: 2026-11-30)
  await q("update work.person set full_name = 'Fatimetou Mint Brahim' where email = 'fatimetou.admin@bumex.mr'");
  await q("update work.person set full_name = 'Aïcha Ould Ahmed' where email like 'nouvelle%'");
  await q("update work.person set full_name = 'Sidi Mohamed Ould Abdallahi' where email = 'sidi.associe@bumex.mr'"); // the shareholder (Reports only)
  // the administrator and the shareholder open on this floor; the administrator also sees the test floor (0.9); Mariem
  // (a manager: she may ask for a deletion, not decide it) works here too, to ask for one the administrator decides (0.8)
  await q("update work.person set default_entity_code = $1 where email in ('mohamed.cheikh@bumex.mr', 'sidi.associe@bumex.mr')", [OFFICE.code]);
  await q("update erp.user_access set test_floor = true where user_id = (select id from work.person where email = 'mohamed.cheikh@bumex.mr')");
  await q("update erp.user_access set entity_codes = array_append(entity_codes, $1) where user_id = (select id from work.person where email = 'mariem.sow@bumex.mr')", [OFFICE.code]);
  await q("update work.client set name = 'Société Atlantique des Mines' where name = 'SNIM'");
  await q("update work.client set name = 'Banque du Sahel' where name = 'Banque Populaire'");

  // ---- the books' frame first: a mission's client becomes a customer on the floor's collective ----
  await change("applyChartTemplate", E, "PCM", "replace");
  await change("createFiscalYear", E, 2026);

  // ---- the team, the clients, the missions, the tickets, the hours ----
  await q("begin");
  try {
    await q("select erp.open_system_session('docs-seed')");
    const person = (pid, email, name, title, capacity = 40) =>
      q(`insert into work.person (id, email, full_name, entity_code, is_super_admin, job_title, department, skills, availability_status, weekly_capacity_hours)
         values ($1, $2, $3, $4, false, $5, 'Conseil', '{Finance,IFRS}', 'available', $6)`, [pid, email, name, OFFICE.code, title, capacity]);
    await person(P.aissata, "aissata.kane@example.mr", "Aïssata Kane", "Associée");
    await person(P.brahim, "brahim.ahmed@example.mr", "Brahim Ould Ahmed", "Manager");
    await person(P.coumba, "coumba.sy@example.mr", "Coumba Sy", "Consultante senior");
    await person(P.yacoub, "yacoub.diop@example.mr", "Yacoub Diop", "Consultant", 32);
    await q(`insert into erp.user_access (user_id, erp_role, entity_codes, modules, manages_access) values
               ($1, 'partner', '{bumex_advisory}', null, false), ($2, 'manager', '{bumex_advisory}', null, false),
               ($3, 'staff', '{bumex_advisory}', null, false), ($4, 'staff', '{bumex_advisory}', null, false)`, [P.aissata, P.brahim, P.coumba, P.yacoub]);

    await q(
      `insert into work.client (id, name, type, status, contact_email, account_manager_id, country, prospect_stage, next_follow_up_at, tax_id, website, notes) values
         ($1, 'Atlas Énergie SA', 'company', 'active', 'direction@atlas.example', $4, 'MR', null, null, '40011122', 'https://atlas.example', 'Client depuis 2022'),
         ($2, 'Groupe Oasis Distribution', 'company', 'active', 'compta@oasis.example', $5, 'MR', null, null, '40012345', null, null),
         ($3, 'Coopérative du Sahel', 'ngo', 'prospect', 'contact@sahel.example', $4, 'MR', 'proposal_sent', '2026-12-03', null, null, 'Proposition envoyée le 20/11')`,
      [C.atlas, C.oasis, C.sahel, P.aissata, P.brahim],
    );
    const mission = (mid, client, owner, name, more) =>
      q(
        `insert into erp.engagement (id, entity_id, client_id, owner_id, name, code, project_kind, status, start_date, deadline, fee_type, fixed_fee, budget_hours, description, priority)
         values ($1, $2, $3, $4, $5, null, 'client_mission', $6, $7, $8, $9, $10, $11, $12, $13)`,
        [mid, E, client, owner, name, more.status ?? "active", more.start, more.deadline, more.fee ?? "fixed", more.amount ?? null, more.hours ?? null, more.description ?? null, more.priority ?? "medium"],
      );
    await mission(M.diag, C.atlas, P.aissata, "Diagnostic financier 2026", { start: "2026-09-01", deadline: "2026-12-20", amount: 1800000, hours: 220, description: "Diagnostic de la structure financière et du besoin en fonds de roulement", priority: "high" });
    await mission(M.valuation, C.oasis, P.brahim, "Évaluation de la filiale logistique", { start: "2026-08-15", deadline: "2026-11-20", fee: "time", amount: 950000, hours: 140, description: "Évaluation en vue d'une cession partielle" });
    await mission(M.tax, C.atlas, P.brahim, "Accompagnement fiscal 2027", { status: "planned", start: "2027-01-05", deadline: "2027-04-30", amount: 600000, hours: 80 });
    for (const [m, u, role] of [[M.diag, P.brahim, "manager"], [M.diag, P.coumba, "employee"], [M.diag, P.yacoub, "employee"], [M.valuation, P.coumba, "employee"], [M.valuation, P.yacoub, "employee"]]) {
      await q("insert into erp.engagement_staff (engagement_id, user_id, role) values ($1, $2, $3)", [m, u, role]).catch(() => q("insert into erp.engagement_staff (engagement_id, user_id, role) values ($1, $2, 'employee')", [m, u]));
    }
    await q(
      `insert into work.milestone (id, engagement_id, title, status, due_date, owner_id) values
         ($1, $4, 'Collecte des données', 'completed', '2026-09-30', $6), ($2, $4, 'Rapport provisoire', 'planned', '2026-12-05', $6),
         ($3, $5, 'Note d''évaluation', 'planned', '2026-11-20', $7)`,
      [n(41), n(42), n(43), M.diag, M.valuation, P.aissata, P.brahim],
    );
    const ticket = (tid, m, title, more) =>
      q(
        `insert into erp.task (id, entity_id, engagement_id, title, assignee_id, reporter_id, status, stage_id, priority, due_date, completed_at, estimated_hours)
         values ($1, $2, $3, $4, $5, $6, $7, $7, $8, $9, case when $7 = 'done' then $10::date end, $11)`,
        [tid, E, m, title, more.assignee ?? null, more.reporter, more.status, more.priority ?? "medium", more.due ?? null, more.done ?? today, more.hours ?? null],
      );
    await ticket(T.t1, M.diag, "Analyser les états financiers 2023–2025", { assignee: P.coumba, reporter: P.brahim, status: "in_progress", priority: "high", due: "2026-12-02", hours: 16 });
    await ticket(T.t2, M.diag, "Entretien avec la direction financière", { assignee: P.brahim, reporter: P.aissata, status: "done", due: "2026-11-18", done: "2026-11-24", hours: 4 });
    await ticket(T.t3, M.diag, "Tableau de flux de trésorerie prévisionnel", { assignee: P.yacoub, reporter: P.brahim, status: "todo", priority: "high", due: "2026-11-26", hours: 12 });
    await ticket(T.t4, M.diag, "Rédiger le rapport provisoire", { reporter: P.aissata, status: "todo", priority: "medium", due: "2026-12-05" });
    await ticket(T.t5, M.valuation, "Valorisation par les flux actualisés", { assignee: P.coumba, reporter: P.brahim, status: "review", priority: "urgent", due: "2026-11-19", hours: 20 });
    await ticket(T.t6, M.valuation, "Obtenir les contrats de bail", { assignee: P.yacoub, reporter: P.brahim, status: "blocked", priority: "medium", due: "2026-11-25", hours: 2 })
      .catch(() => ticket(T.t6, M.valuation, "Obtenir les contrats de bail", { assignee: P.yacoub, reporter: P.brahim, status: "todo", due: "2026-11-25", hours: 2 }));
    await ticket(T.t7, M.valuation, "Comparables de marché", { assignee: P.yacoub, reporter: P.brahim, status: "done", due: "2026-11-10", done: "2026-11-23", hours: 6 });
    await ticket(T.t8, M.tax, "Préparer la lettre de mission", { assignee: P.brahim, reporter: P.aissata, status: "todo", due: "2026-12-10" });
    await q(
      `insert into work.subtask (id, task_id, title, is_done, assignee_id, position, completed_at, created_by) values
         ($1, $4, 'Bilan et compte de résultat 2023', true, $5, 0, now(), $6), ($2, $4, 'Bilan et compte de résultat 2024', true, $5, 1, now(), $6),
         ($3, $4, 'Bilan et compte de résultat 2025', false, $5, 2, null, $6)`,
      [n(51), n(52), n(53), T.t1, P.coumba, P.brahim],
    );
    await q(
      `insert into work.comment (id, subject_type, subject_id, author_id, body, is_internal) values
         ($1, 'ticket', $3, $4, 'Les comptes 2025 ne sont pas encore arrêtés : je relance le DAF lundi.', true),
         ($2, 'ticket', $5, $6, 'Le taux d''actualisation retenu est à valider avec Aïssata.', true)`,
      [n(61), n(62), T.t1, P.coumba, T.t5, P.brahim],
    );
    // the week's hours (Monday 23 to Friday 27 November) and an approved week before
    const hours = [
      [P.coumba, M.diag, "2026-11-23", 420], [P.coumba, M.diag, "2026-11-24", 480], [P.coumba, M.valuation, "2026-11-25", 360], [P.coumba, M.diag, "2026-11-26", 450],
      [P.yacoub, M.valuation, "2026-11-23", 300], [P.yacoub, M.diag, "2026-11-24", 240], [P.yacoub, M.valuation, "2026-11-26", 360],
      [P.brahim, M.diag, "2026-11-24", 180], [P.brahim, M.valuation, "2026-11-25", 240], [P.aissata, M.diag, "2026-11-24", 120],
      [P.coumba, M.diag, "2026-11-17", 450], [P.coumba, M.valuation, "2026-11-18", 420],
    ];
    let k = 100;
    for (const [u, m, day, minutes] of hours) {
      // the line of the mission they worked on (an empty line reads "Mission à préciser")
      await q("insert into erp.time_entry (id, entity_id, engagement_id, user_id, work_date, minutes, mission) values ($1, $2, $3, $4, $5, $6, $7)", [n(k++), E, m, u, day, minutes, m === M.diag ? "Analyse financière" : "Modélisation"]);
    }
    await q("insert into work.timesheet_week (user_id, week_start, entity_id, status, submitted_at, reviewed_at, reviewed_by) values ($1, '2026-11-16', $2, 'approved', '2026-11-21T16:00:00Z', '2026-11-22T09:00:00Z', $3)", [P.coumba, E, P.brahim]);
    await q("insert into work.timesheet_week (user_id, week_start, entity_id, status, submitted_at) values ($1, '2026-11-23', $2, 'submitted', '2026-11-27T17:30:00Z')", [P.coumba, E]);
    await q(
      `insert into work.activity (id, user_id, action, subject_type, subject_id, metadata, entity_code) values
         ($1, $3, 'Moved ticket from À faire to En cours', 'task', $4, '{"kind":"status_change","from":"À faire","to":"En cours"}', $5),
         ($2, $6, 'Completed ticket', 'task', $7, '{"kind":"status_change","from":"En cours","to":"Terminé"}', $5)`,
      [n(71), n(72), P.coumba, T.t1, OFFICE.code, P.brahim, T.t2],
    );
    await q(
      `insert into work.notification (id, user_id, type, title, body, subject_type, subject_id, skip_email) values
         ($1, (select id from work.person where email = 'mohamed.cheikh@bumex.mr'), 'mention', 'Mentioned in a comment', 'Coumba Sy mentioned you on Analyser les états financiers 2023–2025.', 'ticket', $2, true)`,
      [n(81), T.t1],
    );
    await q("commit");
  } catch (error) {
    await q("rollback").catch(() => undefined);
    throw error;
  }

  // ---- the books ----
  const firstAccount = (prefix) => id("select id from erp.account where entity_id = $1 and code like $2 and is_postable and not is_auxiliary order by code limit 1", [E, `${prefix}%`]);
  const journal = (code) => id("select id from erp.journal where entity_id = $1 and code = $2", [E, code]);

  await change("addBankAccount", { entityId: E, name: "BMCI · compte courant", bankName: "Banque Mauritanienne pour le Commerce International", accountNumber: "00012 34567 89", currency: "MRU", glAccountId: await firstAccount("5501"), journalId: await journal("BQ"), showOnInvoices: true });
  await change("addBankAccount", { entityId: E, name: "Caisse siège", bankName: "Caisse", currency: "MRU", glAccountId: await firstAccount("560"), journalId: await journal("CA"), isCash: true });
  const bank = await id("select id from erp.bank_account where entity_id = $1 and name = $2", [E, "BMCI · compte courant"]);

  await change("addCustomer", { entityId: E, name: "Sahara Logistics SARL", regime: "standard", country: "MR", defaultCurrency: "MRU", paymentTermsDays: 45, email: "finance@sahara.example", nif: "40098765" });
  const customer = (name) => id("select id from erp.customer where entity_id = $1 and name = $2", [E, name]);
  const atlas = await customer("Atlas Énergie SA");
  const oasis = await customer("Groupe Oasis Distribution");
  const sahara = await customer("Sahara Logistics SARL");

  // invoices: posted and overdue (one beyond 90 days), posted and not yet due, validated, a draft
  const invoice = async (customerId, date, lines, { post = true, validate = true, dueDays = 30, engagementId } = {}) => {
    const state = await change("createInvoice", { entityId: E, customerId, engagementId, date, dueDays, currency: "MRU", bankAccountId: bank, lines });
    const made = state.salesInvoices.find((i) => i.entityId === E && i.status === "draft" && i.customerId === customerId && i.date === date);
    if (!made) throw new Error(`docs office: the invoice of ${date} was not found after its creation`);
    if (validate) await change("validateInvoice", made.id);
    if (post) await change("postInvoice", made.id);
    return made;
  };
  const line = (description, quantity, unitPrice, more = {}) => ({ description, quantity, unitPrice, serviceCategory: "ADVISORY", ...more });
  const ras7 = await id("select id from erp.tax_code where entity_id = $1 and code = 'RAS-7'", [E]);
  await invoice(atlas, "2026-07-15", [line("Diagnostic financier — acompte à la commande", 1, 540000)], { engagementId: M.diag });
  const paid = await invoice(oasis, "2026-09-01", [line("Évaluation de la filiale — phase 1", 1, 300000), line("Frais de déplacement", 1, 25000)], { engagementId: M.valuation });
  const nearlyPaid = await invoice(sahara, "2026-09-20", [line("Revue des procédures de trésorerie", 6, 60000)]);
  const overpaid = await invoice(oasis, "2026-11-10", [line("Évaluation de la filiale — phase 2", 1, 280000)], { engagementId: M.valuation });
  const withheld = await invoice(atlas, "2026-10-15", [line("Diagnostic financier — revue du besoin en fonds de roulement", 1, 400000, { withholdingCodeId: ras7 }), line("Frais de mission", 1, 30000)], { engagementId: M.diag });
  const credited = await invoice(sahara, "2026-10-05", [line("Frais d'ouverture de dossier", 1, 50000)]);
  await invoice(sahara, "2026-11-24", [line("Assistance à la clôture annuelle", 4, 75000)], { post: false });
  const draft = await invoice(atlas, "2026-11-27", [line("Diagnostic financier — deuxième échéance", 1, 540000)], { post: false, validate: false, engagementId: M.diag });
  const net = async (inv) => {
    const state = (await act(ME, "reloadVanguardAction"))?.state;
    return Number(state?.salesInvoices?.find((i) => i.id === inv.id)?.netPayable ?? 0);
  };

  // receipts: one invoice paid in full (from the statement); one 300 short (a difference for the administrator); one
  // overpaid by 200 (the same); one in part, far beyond the threshold; an advance not yet lettered
  const paidTotal = await net(paid);
  await change("recordPayment", { entityId: E, customerId: oasis, date: "2026-10-02", currency: "MRU", amountTxn: paidTotal, bankAccountId: bank, reference: "VIR OASIS 0210", allocations: [{ invoiceId: paid.id, amountTxn: paidTotal }] });
  const shortTotal = await net(nearlyPaid);
  await change("recordPayment", { entityId: E, customerId: sahara, date: "2026-11-06", currency: "MRU", amountTxn: shortTotal - 300, bankAccountId: bank, reference: "VIR SAHARA 0611", allocations: [{ invoiceId: nearlyPaid.id, amountTxn: shortTotal - 300 }] });
  const overTotal = await net(overpaid);
  await change("recordPayment", { entityId: E, customerId: oasis, date: "2026-11-20", currency: "MRU", amountTxn: overTotal + 200, bankAccountId: bank, reference: "VIR OASIS 2011", allocations: [{ invoiceId: overpaid.id, amountTxn: overTotal }] });
  await change("recordPayment", { entityId: E, customerId: atlas, date: "2026-11-16", currency: "MRU", amountTxn: 250000, bankAccountId: bank, reference: "VIR ATLAS 1611", allocations: [{ invoiceId: withheld.id, amountTxn: 250000 }] });
  await change("recordPayment", { entityId: E, customerId: sahara, date: "2026-11-18", currency: "MRU", amountTxn: 200000, bankAccountId: bank, reference: "VIR SAHARA ACOMPTE" });
  // a credit note settles a fee invoice charged by mistake
  await change("createCreditNote", credited.id, "Frais non dus : dossier ouvert en 2025", today);
  await change("importStatement", bank, [
    { date: "2026-10-02", amount: paidTotal, description: "VIR RECU GROUPE OASIS DISTRIBUTION", reference: "VIR OASIS 0210" },
    { date: "2026-10-31", amount: -4500, description: "FRAIS TENUE DE COMPTE OCTOBRE" },
    { date: "2026-11-05", amount: -150000, description: "CHEQUE 0012457 LOYER NOVEMBRE" },
    { date: "2026-11-18", amount: 200000, description: "VIR RECU SAHARA LOGISTICS ACOMPTE" },
    { date: "2026-11-25", amount: -2500, description: "CERTIFICATION CHEQUE" },
  ]);

  // a supplier and its invoice to approve; a draft entry left to finish
  await change("addSupplier", { entityId: E, name: "Imprimerie du Fleuve", regime: "standard", paymentTermsDays: 30, email: "factures@fleuve.example" });
  const supplier = await id("select id from erp.supplier where entity_id = $1 and name = $2", [E, "Imprimerie du Fleuve"]);
  const expense = await firstAccount("6331"); // honoraires
  await change("createSupplierInvoice", { entityId: E, supplierId: supplier, supplierRef: "IF-2026-118", date: "2026-11-12", currency: "MRU", totalHt: 85000, expenseAccountId: expense, description: "Impression des rapports annuels" });
  // the month's subcontracting, posted (the result is not the revenue alone)
  const posted = await change("createDraft", { entityId: E, journalId: await journal("OD"), date: "2026-10-31", description: "Sous-traitance missions d'octobre", currency: "MRU", lines: [{ accountId: expense, debitTxn: 420000 }, { accountId: await firstAccount("408"), creditTxn: 420000 }] });
  await change("postEntry", posted.entries.filter((e) => e.entityId === E && e.status === "draft").at(-1).id);
  await change("createDraft", { entityId: E, journalId: await journal("OD"), date: "2026-11-26", description: "Provision honoraires avocat (à compléter)", currency: "MRU", lines: [{ accountId: expense, debitTxn: 120000 }, { accountId: await firstAccount("408"), creditTxn: 120000 }] })
    .catch((e) => console.log(`  · ${e.message}`));

  // ---- treasury (part 8): a USD account and the rates, a two-currency transfer and a cash deposit to make, a rule
  // on the rent, a supplier invoice approved and its payment on the statement, a line in suspense, one reconciled,
  // a loan with four instalments paid and the fifth overdue ----
  for (const day of ["2026-11-20", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", today]) {
    await change("setFxRate", { date: day, from: "USD", to: "MRU", rate: 39.85, source: "BCM" });
  }
  await change("addBankAccount", { entityId: E, name: "BMCI · compte USD", bankName: "Banque Mauritanienne pour le Commerce International", accountNumber: "00012 34567 90", iban: "MR13 0002 1000 0123 4567 9012 345", bic: "BMCIMRMR", currency: "USD", glAccountId: await firstAccount("5502"), journalId: await journal("BQ") });
  const usd = await id("select id from erp.bank_account where entity_id = $1 and name = $2", [E, "BMCI · compte USD"]);
  await change("importStatement", usd, [
    { date: "2026-11-02", amount: 12000, description: "VIR RECU SAHEL ENERGY CONSULTING", reference: "SWIFT 2611" },
    { date: "2026-11-24", amount: -5000, description: "VIR INTERNE CESSION USD VERS MRU", reference: "CES-1124" },
  ]);
  await change("importStatement", bank, [
    { date: "2026-11-24", amount: 198500, description: "VIREMENT INTERNE CESSION USD", reference: "CES-1124" },
    { date: "2026-11-26", amount: 50000, description: "VIREMENT INTERNE VERSEMENT ESPECES", reference: "VERS-26" },
    { date: "2026-11-21", amount: -120000, description: "VIR EMIS CABINET HORIZON CONSEIL JURIDIQUE", reference: "VE-2111" },
    { date: "2026-11-19", amount: 75000, description: "VIR RECU REF 88412", reference: "88412" },
  ]);
  await change("addBankRule", { entityId: E, pattern: "LOYER", label: "Loyer des bureaux", accountId: await firstAccount("6200") });
  await change("addSupplier", { entityId: E, name: "Cabinet Horizon Conseil juridique", regime: "standard", paymentTermsDays: 15, email: "compta@horizon.example" });
  const horizon = await id("select id from erp.supplier where entity_id = $1 and name = $2", [E, "Cabinet Horizon Conseil juridique"]);
  let st = await change("createSupplierInvoice", { entityId: E, supplierId: horizon, supplierRef: "CH-2026-77", date: "2026-11-05", currency: "MRU", totalHt: 120000, taxCodeId: null, withholdingCodeId: null, expenseAccountId: expense, description: "Consultation juridique — contrats de bail" });
  // approved by someone else than who prepared it (separation of duties): Mariem, a manager on the floor
  const approved = await act("mariem.sow", "runVanguardChangeAction", { args: [{ calls: [{ name: "approveSupplierInvoice", input: 0, args: [st.supplierInvoices.find((x) => x.supplierRef === "CH-2026-77").id], ids: [] }], result: 1 }] });
  if (!approved?.ok) throw new Error(`docs office: approveSupplierInvoice refused — ${approved?.error ?? JSON.stringify(approved).slice(0, 300)}`);
  // the Oasis transfer reconciled to its receipt; the unexplained 75 000 parked in suspense
  st = (await act(ME, "reloadVanguardAction")).state;
  const statementLine = (text) => st.bankTransactions.find((t) => t.description === text);
  const oasisReceipt = st.customerPayments.find((x) => x.reference === "VIR OASIS 0210");
  await change("matchToPayment", statementLine("VIR RECU GROUPE OASIS DISTRIBUTION").id, oasisReceipt.id);
  await change("bookToSuspense", statementLine("VIR RECU REF 88412").id);
  // a loan drawn in June, four instalments paid, the fifth (1 November) overdue
  st = await change("addLoan", { entityId: E, lender: "BMCI", reference: "BMCI-PRET-2026-014", currency: "MRU", principal: 6000000, annualRate: 0.09, months: 36, startDate: "2026-06-01", frequency: "monthly", method: "annuity", feePerInstalment: 2500, bankAccountId: bank, notes: "Financement de l'aménagement des bureaux", postDrawdown: true });
  const loan = st.loans.find((x) => x.reference === "BMCI-PRET-2026-014");
  for (const [no, day] of [[1, "2026-07-01"], [2, "2026-08-01"], [3, "2026-09-01"], [4, "2026-10-01"]]) await change("payInstalment", { loanId: loan.id, instalmentNo: no, date: day });

  // ---- suppliers (part 9): an invoice entered by Mariem waiting for the manager's approval (≥ 100 000 incl. tax),
  // and a consultant whose invoices bear the 3 % withholding we pay to the Treasury ----
  const asMariem = async (name, ...args) => {
    const r = await act("mariem.sow", "runVanguardChangeAction", { args: [{ calls: [{ name, input: 0, args, ids: [] }], result: 1 }] });
    if (!r?.ok) throw new Error(`docs office: ${name} (Mariem) refused — ${r?.error ?? JSON.stringify(r).slice(0, 300)}`);
    return r.state;
  };
  const vat16 = await id("select id from erp.tax_code where entity_id = $1 and code = 'TVA-16'", [E]);
  const ras3 = await id("select id from erp.tax_code where entity_id = $1 and code = 'RAS-3'", [E]);
  await asMariem("createSupplierInvoice", { entityId: E, supplierId: horizon, supplierRef: "CH-2026-91", date: "2026-11-20", currency: "MRU", totalHt: 90000, taxCodeId: vat16, withholdingCodeId: null, expenseAccountId: expense, description: "Revue juridique des contrats clients" });
  await change("addSupplier", { entityId: E, name: "Ely Salem · consultant indépendant", regime: "standard", withholdingCodeId: ras3, paymentTermsDays: 15, email: "ely.salem@example.mr", nif: "40055667" });
  const ely = await id("select id from erp.supplier where entity_id = $1 and name = $2", [E, "Ely Salem · consultant indépendant"]);
  st = await asMariem("createSupplierInvoice", { entityId: E, supplierId: ely, supplierRef: "ES-14", date: "2026-11-08", currency: "MRU", totalHt: 240000, taxCodeId: null, expenseAccountId: expense, description: "Mission d'appui · modélisation financière Atlas" });
  await change("approveSupplierInvoice", st.supplierInvoices.find((x) => x.supplierRef === "ES-14").id);

  // ---- fixed assets (part 11) and HR (part 12), before the periods are locked: three categories, five assets (one bought
  // through the bank in February, one taken over at its book value, one sold in October), the year's depreciation left to post; the team's
  // HR records (linked to the people by their e-mail) and the payroll of August to October posted ----
  const category = async (codeKey, name, months, asset, depr) => {
    await change("addAssetCategory", { entityId: E, code: codeKey, name, lifeMonths: months, method: "linear", assetAccountId: await firstAccount(asset), accDeprAccountId: await firstAccount(depr) });
    return id("select id from erp.asset_category where entity_id = $1 and code = $2", [E, codeKey]);
  };
  const itCat = await category("IT", "Matériel informatique", 36, "2183", "2814");
  const carCat = await category("VEHICLE", "Matériel de transport", 60, "2182", "2812");
  const furnCat = await category("FURNITURE", "Mobilier de bureau", 120, "2184", "2815");
  await change("addAsset", { entityId: E, name: "Serveur de fichiers", serial: "SRV-2026-01", categoryId: itCat, acquisitionDate: "2026-02-15", cost: 1200000, location: "Siège · salle serveur", acquisition: { credit: "bank", bankAccountId: bank, vatAmount: 192000 } });
  await change("addAsset", { entityId: E, name: "Véhicule de liaison", serial: "AA-1234-NKT", categoryId: carCat, acquisitionDate: "2025-09-01", cost: 8500000, residual: 500000, location: "Parking du siège", notes: "Repris au bilan d'ouverture", accumulated: 566667 });
  await change("addAsset", { entityId: E, name: "Mobilier de l'open space", categoryId: furnCat, acquisitionDate: "2026-06-10", cost: 950000, location: "Siège · open space" });
  await change("addAsset", { entityId: E, name: "Ordinateurs portables (6)", serial: "LAP-2026-06", categoryId: itCat, acquisitionDate: "2026-09-05", cost: 1080000, location: "Siège · service informatique" });
  // an old printer taken over with its depreciation, sold in October at a loss (the disposal posts the year to the date)
  await change("addAsset", { entityId: E, name: "Imprimante laser (ancien siège)", serial: "PRN-2024-06", categoryId: itCat, acquisitionDate: "2024-06-01", cost: 480000, location: "Réserve", notes: "Reprise au bilan d'ouverture", accumulated: 253333.33 });
  const printer = await id("select id from erp.asset where entity_id = $1 and serial = 'PRN-2024-06'", [E]);
  await change("disposeAsset", { assetId: printer, date: "2026-10-20", proceeds: 60000, bankAccountId: bank, reason: "Vendue à un salarié" });

  const employee = (firstName, lastName, jobTitle, department, cat, hireDate, grossSalary, allowances, email, contractType = "CDI") =>
    change("addEmployee", { entityId: E, firstName, lastName, jobTitle, department, category: cat, hireDate, grossSalary, allowances, email, contractType });
  await employee("Aïssata", "Kane", "Associée", "Direction", "partner", "2019-03-01", 1450000, 250000, "aissata.kane@example.mr", "Associé");
  await employee("Brahim", "Ould Ahmed", "Manager", "Conseil", "manager", "2021-09-01", 780000, 120000, "brahim.ahmed@example.mr");
  await employee("Coumba", "Sy", "Consultante senior", "Conseil", "senior", "2023-01-15", 420000, 60000, "coumba.sy@example.mr");
  await employee("Yacoub", "Diop", "Consultant", "Conseil", "assistant", "2024-10-01", 280000, 40000, "yacoub.diop@example.mr");
  await employee("Mariam", "Ba", "Assistante de direction", "Support", "support", "2022-05-02", 220000, 30000, undefined);
  await employee("Sidi Mohamed", "Vall", "Stagiaire", "Conseil", "intern", "2026-09-01", 80000, 0, undefined, "Stage");
  for (const [month, day] of [["2026-08", "2026-08-31"], ["2026-09", "2026-09-30"], ["2026-10", "2026-10-31"]]) await change("postPayroll", E, month, day);

  // ---- accounting (part 10): EUR rates and more USD ones; a non-resident customer invoiced in USD and paid in part
  // into the USD account (something to revalue at the year end); an entry posted then reversed; 2027 created; January
  // to September locked, October soft-closed. Last: locking needs every posting of those months done. ----
  for (const [day, from, rate] of [["2026-10-01", "USD", 39.6], ["2026-10-10", "USD", 39.5], ["2026-11-02", "USD", 39.7], ["2026-11-27", "EUR", 43.1], [today, "EUR", 43.05], ["2026-11-27", "MAD", 4.02]]) { // MAD: BUMEX Maroc converted on the holding (15.4)
    await change("setFxRate", { date: day, from, to: "MRU", rate, source: "BCM" });
  }
  await change("addCustomer", { entityId: E, name: "Sahel Energy Consulting Ltd", regime: "non_resident", country: "XX", defaultCurrency: "USD", paymentTermsDays: 30, email: "accounts@sahel-energy.example" });
  const sahelEnergy = await customer("Sahel Energy Consulting Ltd");
  st = await change("createInvoice", { entityId: E, customerId: sahelEnergy, date: "2026-10-10", currency: "USD", fxRate: 39.5, bankAccountId: usd, lines: [{ description: "Due diligence financière — rapport final", quantity: 1, unitPrice: 15000, serviceCategory: "ADVISORY" }] });
  const usdInvoice = st.salesInvoices.find((i) => i.entityId === E && i.status === "draft" && i.customerId === sahelEnergy);
  await change("postInvoice", usdInvoice.id);
  st = await change("recordPayment", { entityId: E, customerId: sahelEnergy, date: "2026-11-02", currency: "USD", amountTxn: 12000, bankAccountId: usd, reference: "SWIFT 2611", allocations: [{ invoiceId: usdInvoice.id, amountTxn: 12000 }] });
  const usdReceipt = st.customerPayments.find((x) => x.reference === "SWIFT 2611");
  await change("matchToPayment", st.bankTransactions.find((t) => t.description === "VIR RECU SAHEL ENERGY CONSULTING").id, usdReceipt.id);
  // an entry posted to the wrong account, then reversed
  st = await change("createDraft", { entityId: E, journalId: await journal("OD"), date: "2026-11-03", description: "Frais de déplacement Atlas (imputation erronée)", currency: "MRU", lines: [{ accountId: await firstAccount("6310"), debitTxn: 18000 }, { accountId: await firstAccount("408"), creditTxn: 18000 }] });
  const wrong = st.entries.find((e) => e.entityId === E && e.status === "draft" && e.description.startsWith("Frais de déplacement Atlas"));
  await change("postEntry", wrong.id);
  await change("reverseEntry", wrong.id, today, "erreur d'imputation : frais refacturables au client");
  // the next year (the revaluation's reversal goes there), and the periods closed so far
  st = await change("createFiscalYear", E, 2027);
  const fy2026 = st.fiscalYears.find((f) => f.entityId === E && f.label === "2026");
  const periods = st.periods.filter((x) => x.entityId === E && x.fiscalYearId === fy2026.id).sort((a, b) => a.periodNo - b.periodNo);
  for (const period of periods.filter((x) => x.periodNo <= 9)) await change("setPeriodStatus", period.id, "locked");
  await change("setPeriodStatus", periods.find((x) => x.periodNo === 10).id, "soft_closed");

  // a deletion asked by someone who may not delete: the administrator decides (Settings › Deletion requests)
  const asked = await act("mariem.sow", "runVanguardChangeAction", { args: [{ calls: [{ name: "requestDeletion", input: 0, args: [{ table: "sales_invoice", rowId: draft.id, label: "Facture brouillon · Atlas Énergie SA · MRU 540 000", reason: "Saisie en double avec la facture du 24 novembre", entityId: E }], ids: [] }], result: 1 }] });
  if (!asked?.ok) console.log(`  · requestDeletion: ${asked?.error ?? JSON.stringify(asked).slice(0, 200)}`);

  // ---- parts 1–3: the administrator's own tickets, hours and weeks (work.mjs) ----
  await seedWork({ q, act, ME, E, office: OFFICE, adminEmail: "mohamed.cheikh@bumex.mr" });
  // ---- parts 4, 5 and 14: missions in every state, assignments, milestones, contracts, notes, documents, the rack ----
  await seedRelations({ q, act, ME, E, office: OFFICE, change, adminEmail: "mohamed.cheikh@bumex.mr" });
  // ---- parts 15 and 16: the finance archive, the holding, the mailbox, an invitation, the test floor ----
  await seedAdmin({ q, act, ME, E, office: OFFICE, change, adminEmail: "mohamed.cheikh@bumex.mr" });

  // the pictures' administrator, with their own address (the People list shows the e-mail)
  // (the address is locked by a trigger: in this throwaway database, the superuser sets it with the triggers off)
  await q("begin");
  await q("set local session_replication_role = replica");
  await q("update work.person set email = 'el.havedh@bumex.mr' where email = 'mohamed.cheikh@bumex.mr'");
  await q("update work.mail_connection set ms_email = 'el.havedh@bumex.mr' where ms_email = 'mohamed.cheikh@bumex.mr'"); // his linked mailbox (16.3)
  await q("commit");

  return { entityId: E, bankId: bank };
}
