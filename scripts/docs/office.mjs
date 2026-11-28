// The documentation's office (scripts/docs/shots.mjs), on top of the smoke test's (scripts/smoke/seed.mjs: its people
// sign in; the administrator the pictures are taken as, the smoke's mohamed.cheikh, is shown as El Havedh Mohamed Saleh): BUMEX Advisory, a floor of its own with a
// fictional team, clients, missions, tickets and hours (written as the smoke seed writes them, by the database's
// superuser), and books kept through the app's own engine calls as a person makes them (the server action that saves
// every change of Vanguard): the chart, the fiscal year, a bank account and a cash desk, customers, invoices in every
// state, a receipt, a statement to reconcile, a supplier invoice to approve, a draft entry. Nothing here is real.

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
      await q("insert into erp.time_entry (id, entity_id, engagement_id, user_id, work_date, minutes, mission) values ($1, $2, $3, $4, $5, $6, '')", [n(k++), E, m, u, day, minutes]);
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
  const line = (description, quantity, unitPrice, more = {}) => ({ description, quantity, unitPrice, serviceCategory: "advisory", ...more });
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

  // a deletion asked by someone who may not delete: the administrator decides (Settings › Deletion requests)
  const asked = await act("mariem.sow", "runVanguardChangeAction", { args: [{ calls: [{ name: "requestDeletion", input: 0, args: [{ table: "sales_invoice", rowId: draft.id, label: "Facture brouillon · Atlas Énergie SA · MRU 540 000", reason: "Saisie en double avec la facture du 24 novembre", entityId: E }], ids: [] }], result: 1 }] });
  if (!asked?.ok) console.log(`  · requestDeletion: ${asked?.error ?? JSON.stringify(asked).slice(0, 200)}`);

  return { entityId: E, bankId: bank };
}
