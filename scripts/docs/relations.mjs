// Parts 4, 5 and 14 of the documentation (Missions, Clients and contracts, Archives and documents): BUMEX Advisory's
// missions in every state, its people's assignments, milestones, contracts, notes, comments and documents, and the
// archive rack, on top of the office (office.mjs) and the administrator's work (work.mjs). Missions, milestones and
// contracts are written by the database's superuser in a system session, as the office's are; assignments and the
// rack go through the engine's calls (`change`), notes, comments and documents through the app's server actions as
// the administrator (real authors, history and files). Nothing here is real.

const n = (k) => `00000000-0000-4000-9000-${String(k).padStart(12, "0")}`;

export const RELATIONS = {
  missions: { audit: n(401), market: n(402), tax24: n(403), mines: n(404), port: n(405), ifrs: n(406), method: n(407) },
  contracts: { frame: n(421), letter: n(422), tax25: n(423), maint: n(424) },
};

// a small PDF, the same for every document (its title differs)
const PDF = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj
trailer << /Root 1 0 R >>
%%EOF
`;

export async function seedRelations({ q, act, ME, E, office, change, adminEmail }) {
  const P = office.people;
  const C = office.clients;
  const M = office.missions;
  const R = RELATIONS.missions;
  const K = RELATIONS.contracts;
  const one = async (sql, params = []) => (await q(sql, params)).rows[0];
  const admin = (await one("select id from work.person where email = $1", [adminEmail])).id;
  const work = (await one("select id from erp.engagement where entity_id = $1 and name = 'Revue des procédures internes'", [E])).id;

  await q("begin");
  try {
    await q("select erp.open_system_session('docs-seed')");

    // missions in every state: three finished files for the rack, one to archive, one on hold, one cancelled, an
    // internal one with no client
    const mission = (id, client, owner, name, more) =>
      q(
        `insert into erp.engagement (id, entity_id, client_id, owner_id, name, code, project_kind, status, start_date, deadline, fee_type, fixed_fee, budget_hours, description, priority, completed_at)
         values ($1, $2, $3, $4, $5, null, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [id, E, client, owner, name, more.kind ?? "client_mission", more.status, more.start, more.deadline, more.fee ?? "fixed", more.amount ?? null, more.hours ?? null, more.description, more.priority ?? "medium", more.completed ?? null],
      );
    await mission(R.audit, C.atlas, P.aissata, "Audit de conformité 2025", { status: "completed", start: "2025-11-03", deadline: "2026-03-31", completed: "2026-04-15", amount: 1200000, hours: 160, description: "Revue de conformité réglementaire et fiscale de l'exercice 2025" });
    await mission(R.market, C.atlas, P.brahim, "Étude de marché · énergies renouvelables", { status: "completed", start: "2026-08-03", deadline: "2026-10-30", completed: "2026-11-05", amount: 650000, hours: 90, description: "Taille du marché, concurrents et scénarios d'entrée" });
    await mission(R.tax24, C.oasis, P.brahim, "Revue fiscale 2024", { status: "completed", start: "2025-01-13", deadline: "2025-06-30", completed: "2025-07-10", fee: "time", amount: 480000, hours: 60, description: "Revue des déclarations fiscales 2024 et des risques" });
    await mission(R.mines, C.oasis, P.aissata, "Évaluation d'actifs miniers 2014", { status: "completed", start: "2014-02-03", deadline: "2014-06-30", completed: "2014-07-15", amount: 900000, hours: 120, description: "Évaluation d'actifs en vue d'une cession" });
    await mission(R.port, C.oasis, P.brahim, "Due diligence · port de Nouadhibou", { status: "on_hold", start: "2026-10-12", deadline: "2027-01-29", amount: 1500000, hours: 180, description: "Due diligence financière et juridique, en attente des données du vendeur", priority: "high" });
    await mission(R.ifrs, null, admin, "Formation IFRS interne", { kind: "internal_tool", status: "cancelled", start: "2026-09-07", deadline: "2026-10-30", amount: null, hours: 24, description: "Session de formation de l'équipe aux normes IFRS 16" });
    await mission(R.method, null, P.aissata, "Méthodologie d'évaluation 2027", { kind: "internal_product", status: "planned", start: "2027-01-04", deadline: "2027-03-31", amount: null, hours: 60, description: "Mise à jour du guide d'évaluation de l'étage" });
    for (const [m, u] of [[R.audit, P.coumba], [R.audit, P.yacoub], [R.market, P.yacoub], [R.tax24, P.coumba], [R.port, P.coumba], [R.method, admin]]) {
      await q("insert into erp.engagement_staff (engagement_id, user_id, role) values ($1, $2, 'employee')", [m, u]);
    }
    // the time-based file's hours (its value: hours × its own rate, fee ÷ budget)
    let k = 450;
    for (const [u, day, minutes] of [[P.coumba, "2025-03-10", 420], [P.coumba, "2025-03-11", 360], [P.brahim, "2025-03-12", 240]]) {
      await q("insert into erp.time_entry (id, entity_id, engagement_id, user_id, work_date, minutes, mission) values ($1, $2, $3, $4, $5, $6, 'Revue des déclarations')", [n(k++), E, R.tax24, u, day, minutes]);
    }

    // milestones in every state
    await q(
      `insert into work.milestone (id, engagement_id, title, status, due_date, owner_id, completed_at) values
         ($1, $6, 'Restitution au conseil d''administration', 'in_progress', '2026-12-15', $9, null),
         ($2, $7, 'Validation du modèle de valorisation', 'delayed', '2026-11-16', $10, null),
         ($3, $8, 'Cartographie des processus validée', 'planned', '2026-12-04', $11, null),
         ($4, $8, 'Rapport final remis', 'planned', '2026-12-18', $11, null),
         ($5, $8, 'Lancement avec la direction', 'completed', '2026-11-04', $11, '2026-11-04T10:00:00Z')`,
      [n(431), n(432), n(433), n(434), n(435), M.diag, M.valuation, work, P.aissata, P.brahim, admin],
    );

    // contracts: one to renew this month, a draft, one past its end, one archived
    await q(
      `insert into work.contract (id, client_id, engagement_id, title, contract_number, status, contract_type, start_date, end_date, signed_date, renewal_date, amount, currency, payment_terms, notes, responsible_user_id, entity_code) values
         ($1, $5, $7, 'Contrat cadre de conseil 2026', 'CT-2026-014', 'active', 'consulting', '2026-01-01', '2026-12-31', '2025-12-18', '2026-12-15', 1800000, 'MRU', '30 jours fin de mois', 'Renouvelable par avenant', $9, $10),
         ($2, $6, $8, 'Lettre de mission · procédures internes', 'LM-2026-031', 'draft', 'consulting', '2026-11-02', '2026-12-18', null, null, 750000, 'MRU', '50 % à la signature, 50 % à la remise', null, $9, $10),
         ($3, $5, $11, 'Mission fiscale 2025', 'CT-2025-009', 'active', 'audit', '2025-11-03', '2026-03-31', '2025-10-28', null, 1200000, 'MRU', '30 jours', null, $12, $10),
         ($4, $6, null, 'Contrat de maintenance 2024', 'CT-2024-022', 'archived', 'maintenance', '2024-01-01', '2024-12-31', '2023-12-15', null, 240000, 'MRU', 'Trimestriel', null, $13, $10)`,
      [K.frame, K.letter, K.tax25, K.maint, C.atlas, C.oasis, M.diag, work, admin, office.code, R.audit, P.aissata, P.brahim],
    );

    await q("commit");
  } catch (error) {
    await q("rollback").catch(() => undefined);
    throw error;
  }

  // the people's assignments (one overlap: Coumba at 120 % the week of 30 November)
  const employee = async (last) => (await one("select id from erp.employee where entity_id = $1 and last_name = $2", [E, last])).id;
  const [coumba, yacoub, brahim, aissata] = [await employee("Sy"), await employee("Diop"), await employee("Ould Ahmed"), await employee("Kane")];
  for (const a of [
    { employeeId: coumba, engagementId: M.diag, start: "2026-11-23", end: "2026-12-18", load: 0.6, role: "Analyste" },
    { employeeId: coumba, engagementId: M.valuation, start: "2026-11-30", end: "2026-12-11", load: 0.6, role: "Modélisation" },
    { employeeId: yacoub, engagementId: work, start: "2026-11-16", end: "2026-12-18", load: 0.5, role: "Consultant" },
    { employeeId: yacoub, engagementId: M.valuation, start: "2026-11-23", end: "2026-12-04", load: 0.4, role: "Consultant" },
    { employeeId: brahim, engagementId: M.valuation, start: "2026-11-09", end: "2026-12-04", load: 0.5, role: "Manager" },
    { employeeId: brahim, engagementId: M.tax, start: "2027-01-04", end: "2027-02-12", load: 0.3, role: "Manager" },
    { employeeId: aissata, engagementId: M.diag, start: "2026-11-02", end: "2026-12-18", load: 0.2, role: "Associée" },
  ]) await change("assign", { entityId: E, ...a });

  // the rack: a file on its shelf, a file past its retention (back-dated here: a person cannot), a file taken out;
  // the market study left to archive
  await change("archiveEngagement", { engagementId: R.audit, kind: "box", boxCount: 2, retentionYears: 10, notes: "Dossier permanent et dossier de travail, classeurs 1 et 2" });
  await change("archiveEngagement", { engagementId: R.mines, kind: "box", boxCount: 1, retentionYears: 10, notes: "Rapport d'évaluation et annexes" });
  await change("archiveEngagement", { engagementId: R.tax24, kind: "binder", retentionYears: 10 });
  await q("update erp.archive_record set archived_at = '2014-07-15', retention_until = '2024-07-15', reference = 'ARC-2014-0007' where engagement_id = $1", [R.mines]);
  const taken = (await one("select id from erp.archive_record where engagement_id = $1", [R.tax24])).id;
  await change("retrieveArchive", taken);

  // notes and comments, by the administrator
  const note = (entityType, entityId, title, body, visibility, pinned) =>
    act(ME, "createNoteAction", { prev: {}, form: { title, body, visibility, pinned: pinned ? "on" : "", entity_type: entityType, entity_id: entityId, return_path: "" } });
  const comment = (entityType, entityId, body) => act(ME, "createCommentAction", { prev: {}, form: { body, entity_type: entityType, entity_id: entityId, is_internal: "on", return_path: "" } });
  for (const r of [
    await note("project", M.diag, "Points d'attention", "Les comptes 2025 ne seront arrêtés que le 10 décembre : prévoir la restitution après cette date.", "team", true),
    await note("client", C.atlas, "Contexte de la relation", "Client depuis 2022 ; la direction financière décide, la direction générale valide les honoraires.", "management", false),
    await comment("project", M.diag, "Restitution prévue le 15 décembre avec le conseil d'administration."),
    await comment("client", C.atlas, "Rendez-vous avec le DAF le 3 décembre pour le renouvellement du contrat cadre."),
    await comment("contract", K.frame, "Avenant de renouvellement à préparer avant le 15 décembre."),
  ]) if (r && (r.error || r.ok === false)) console.log(`  · note/comment: ${r.error ?? JSON.stringify(r).slice(0, 200)}`);

  // documents, one per kind of link and visibility, one archived
  const file = (name) => new File([PDF], name, { type: "application/pdf" });
  for (const d of [
    { title: "Proposition commerciale Atlas 2026", document_type: "proposal", related_type: "client", related_id: C.atlas, visibility: "internal", name: "proposition-atlas-2026.pdf" },
    { title: "Rapport de diagnostic · version provisoire", document_type: "report", related_type: "project", related_id: M.diag, visibility: "management", name: "rapport-diagnostic-v1.pdf" },
    { title: "Contrat cadre de conseil 2026 (signé)", document_type: "contract", related_type: "contract", related_id: K.frame, visibility: "restricted", name: "contrat-cadre-2026.pdf" },
    { title: "Compte rendu · réunion de lancement", document_type: "meeting_note", related_type: "project", related_id: work, visibility: "internal", name: "cr-lancement.pdf" },
  ]) {
    const r = await act(ME, "saveDocumentAction", { form: { title: d.title, description: "", document_type: d.document_type, related_type: d.related_type, related_id: d.related_id, visibility: d.visibility, file: file(d.name) } });
    if (r && r.error) console.log(`  · saveDocumentAction ${d.title}: ${r.error}`);
  }
  const archived = await one("select id from work.document where title = 'Compte rendu · réunion de lancement'");
  if (archived) await act(ME, "changeDocumentAction", { args: [archived.id, "archive"] });
}
