// Parts 15 and 16 of the documentation (Reports and holding, Settings and administration): the old finance archive
// (BUMEX One's invoices, payments, transfers and statements), the holding's books with an intercompany invoice, the
// administrator's Outlook link and the e-mails it read, a pending invitation, the test floor's samples, a few history
// lines. On top of office.mjs, work.mjs and relations.mjs. Finance-archive rows, mail and history are written by the
// database's superuser (the archive is read only in the app); the holding's books go through the engine's calls
// (`change`), invitations and the test floor through the app's server actions as the administrator. Nothing is real.

const n = (k) => `00000000-0000-4000-9000-${String(k).padStart(12, "0")}`;

export async function seedAdmin({ q, act, ME, E, office, change, adminEmail }) {
  const C = office.clients;
  const M = office.missions;
  const one = async (sql, params = []) => (await q(sql, params)).rows[0];
  const admin = (await one("select id from work.person where email = $1", [adminEmail])).id;
  const say = (label, r) => { if (r && (r.error || r.ok === false)) console.log(`  · ${label}: ${r.error ?? JSON.stringify(r).slice(0, 200)}`); };

  await q("begin");
  try {
    await q("select erp.open_system_session('docs-seed')");

    // the finance archive: BUMEX One's records before the books moved to the ERP (read only)
    const invoice = (k, number, client, mission, issue, due, ht, status, approval) =>
      q(
        `insert into work.finance_invoice (id, invoice_number, client_id, engagement_id, contract_id, issue_date, due_date, amount_ht, tax_amount, amount_ttc, currency,
                                          status, notes, approval_status, approved_by, approved_at, created_by, entity_code, created_at, updated_at)
         values ($1, $2, $3, $4, null, $5, $6, $7, round($7 * 0.16), round($7 * 1.16), 'MRU', $8, null, $9, case when $9 = 'approved' then $10 end,
                 case when $9 = 'approved' then now() end, $10, $11, now(), now())`,
        [n(k), number, client, mission, issue, due, ht, status, approval, admin, office.code],
      );
    await invoice(501, "INV-ADV-2025-031", C.atlas, M.diag, "2025-09-30", "2025-10-30", 600000, "paid", "approved");
    await invoice(502, "INV-ADV-2025-044", C.oasis, M.valuation, "2025-11-15", "2025-12-15", 380000, "overdue", "approved");
    await invoice(503, "INV-ADV-2026-002", C.atlas, M.diag, "2026-01-20", "2026-02-19", 250000, "sent", "approved");
    await invoice(504, "INV-ADV-2026-005", C.oasis, null, "2026-02-03", "2026-03-05", 120000, "sent", "pending");
    await q(
      `insert into work.finance_payment (id, invoice_id, client_id, engagement_id, amount, currency, payment_date, method, status, reference, created_by, entity_code, created_at, updated_at)
       values ($1, $2, $3, $4, 696000, 'MRU', '2025-10-28', 'bank_transfer', 'completed', 'VIR ATLAS 2810', $5, $6, now(), now())`,
      [n(511), n(501), C.atlas, M.diag, admin, office.code],
    );
    await q(
      `insert into work.finance_transfer (id, transfer_reference, beneficiary_name, beneficiary_bank, amount, currency, transfer_date, status, category, entity_code, created_at, updated_at) values
         ($1, 'TRF-2025-118', 'Cabinet Horizon Conseil', 'BMCI', 150000, 'MRU', '2025-12-05', 'confirmed', 'supplier', $4, now(), now()),
         ($2, 'TRF-2026-004', 'Loyer siège · SCI Nour', 'BNM', 150000, 'MRU', '2026-01-05', 'sent', 'rent', $4, now(), now()),
         ($3, 'TRF-2026-009', 'Salaires janvier', 'BMCI', 2450000, 'MRU', '2026-01-28', 'planned', 'salary', $4, now(), now())`,
      [n(521), n(522), n(523), office.code],
    );
    await q(
      `insert into work.finance_bank_statement (id, account_label, statement_label, statement_date, currency, entity_code, created_at, updated_at)
       values ($1, 'BMCI · compte courant', 'Relevé décembre 2025', '2025-12-31', 'MRU', $2, now(), now())`,
      [n(531), office.code],
    );
    await q(
      `insert into work.finance_bank_statement_line (id, statement_id, line_date, description, reference, credit_amount, debit_amount, currency, entity_code, created_at) values
         ($1, $4, '2025-12-05', 'VIR EMIS CABINET HORIZON', 'TRF-2025-118', 0, 150000, 'MRU', $5, now()),
         ($2, $4, '2025-12-18', 'VIR RECU GROUPE OASIS', 'INV-ADV-2025-044', 200000, 0, 'MRU', $5, now()),
         ($3, $4, '2025-12-31', 'FRAIS DE TENUE DE COMPTE', null, 0, 4500, 'MRU', $5, now())`,
      [n(532), n(533), n(534), n(531), office.code],
    );

    // the administrator's Outlook link and the e-mails it read (relative to now: the card keeps 30 days)
    await q(
      `insert into work.mail_connection (person_id, ms_email, status, connected_at, last_sync_at) values ($1, $2, 'active', now() - interval '6 days', now() - interval '3 minutes')
       on conflict (person_id) do nothing`,
      [admin, adminEmail],
    );
    const t1 = office.tickets.t1;
    const mail = (k, from, address, subject, ago, status, reason, ticket) =>
      q(
        `insert into work.mail_message (internet_message_id, person_id, graph_id, from_name, from_address, subject, received_at, status, reason, ticket_id)
         values ($1, $2, $3, $4, $5, $6, now() - ($7 || ' hours')::interval, $8, $9, $10)`,
        [`<docs-${k}@example.mr>`, admin, `docs-graph-${k}`, from, address, subject, String(ago), status, reason, ticket],
      );
    await q("update work.mail_message set received_at = now() - interval '26 hours' where internet_message_id = '<docs-0001@atlas.example>'");
    await mail(2, "Coumba Sy", "coumba.sy@example.mr", "RE: Analyser les états financiers 2023–2025", 5, "comment", null, t1);
    await mail(3, "Lettre BMCI Entreprises", "info@bmci.example", "Nos offres de fin d'année", 9, "skipped", "newsletter", null);
    await mail(4, "Microsoft Outlook", "no-reply@microsoft.example", "Réponse automatique : absent du bureau", 30, "skipped", "automatic", null);
    await mail(5, "Directeur financier · Atlas Énergie", "daf@atlas.example", "Merci pour la réunion", 50, "skipped", "not_a_task: Simple remerciement, aucune action demandée.", null);
    await mail(6, "Groupe Oasis Distribution", "compta@oasis.example", "Pièces jointes du bilan 2025", 70, "failed", null, null);

    // the profile: a telephone number
    await q("update work.person set phone = '+222 45 25 00 00' where id = $1", [admin]);

    // history: a field change with its detail
    const t1Title = (await one("select title from erp.task where id = $1", [t1])).title;
    await q(
      `insert into work.activity (id, user_id, action, subject_type, subject_id, metadata, entity_code)
       values ($1, $2, $6, 'task', $3, $4, $5)`,
      [n(541), admin, t1, JSON.stringify({ kind: "field", field: "priority", from: "medium", to: "high" }), office.code, `Updated ticket ${t1Title}`], // as lib/tickets/service.ts writes it
    );

    await q("commit");
  } catch (error) {
    await q("rollback").catch(() => undefined);
    throw error;
  }

  // the holding's books: its chart, its year, a management fee invoiced to BUMEX Advisory (intercompany)
  const H = (await one("select id from erp.entity where code = 'bumex_holding'")).id;
  await change("applyChartTemplate", H, "PCM", "replace").catch((e) => console.log(`  · holding chart: ${e.message}`));
  await change("createFiscalYear", H, 2026).catch((e) => console.log(`  · holding year: ${e.message}`));
  const added = await change("addCustomer", { entityId: H, name: "BUMEX Advisory", regime: "standard", country: "MR", defaultCurrency: "MRU", paymentTermsDays: 30, groupEntityId: E }).catch((e) => console.log(`  · holding customer: ${e.message}`));
  if (added) {
    const customer = await one("select id from erp.customer where entity_id = $1 and name = 'BUMEX Advisory'", [H]);
    if (customer) {
      await change("createInvoice", { entityId: H, customerId: customer.id, date: "2026-10-31", dueDays: 30, currency: "MRU", lines: [{ description: "Frais de gestion du groupe · T3 2026", quantity: 1, unitPrice: 450000, serviceCategory: "ADVISORY" }] }).catch((e) => console.log(`  · holding invoice: ${e.message}`));
      const inv = await one("select id from erp.sales_invoice where entity_id = $1 order by created_at desc limit 1", [H]);
      if (inv) {
        await change("validateInvoice", inv.id).catch((e) => console.log(`  · validate: ${e.message}`));
        await change("postInvoice", inv.id).catch((e) => console.log(`  · post: ${e.message}`));
      }
    }
  }

  // permissions: a pending invitation, the test floor's samples
  say("invitePersonAction", await act(ME, "invitePersonAction", { args: [{ fullName: "Mariama Diallo", email: "mariama.diallo@bumex.mr", homeEntity: office.code, role: "staff" }] }));
  say("prepareTestFloorAction", await act(ME, "prepareTestFloorAction", { args: [] }));
}
