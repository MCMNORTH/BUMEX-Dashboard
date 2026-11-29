// Parts 1–3 of the documentation (My day · My work, Tasks, Time): the administrator's own work on BUMEX Advisory, on top
// of the office's team (office.mjs). Written by the database's superuser in a system session, as the office's tickets
// are, then a move and a comment made through the app's own server actions as the administrator (real history lines,
// real notifications). Nothing here is real.
//
// - the administrator works on Advisory (their home floor: their time goes there), is on "Diagnostic financier 2026"'s
//   team and leads a mission of their own, "Revue des procédures internes";
// - tickets assigned to them (in progress with labels, a late bug, one to estimate, one made from an e-mail), two they
//   reported (one in review to sign off, one in progress), a sub-task of theirs, a comment mentioning them, a link;
// - the floor's board: a "Bloqué" stage, a reason asked to go back or reopen, an estimate asked to enter review;
// - their week of 23 November on tickets and missions, a favourite, their week of 16 November returned for correction;
//   the team's weeks in every state for the review and the calendar.

const n = (k) => `00000000-0000-4000-9000-${String(k).padStart(12, "0")}`;

export const WORK = {
  mission: n(24), // Revue des procédures internes, led by the administrator
  tickets: { bfr: n(211), stock: n(212), board: n(213), purchases: n(214), controls: n(215), mail: n(216) },
};

export async function seedWork({ q, act, ME, E, office, adminEmail }) {
  const P = office.people;
  const M = office.missions;
  const T = office.tickets;
  const W = WORK.tickets;
  const one = async (sql, params = []) => (await q(sql, params)).rows[0];
  const admin = (await one("select id from work.person where email = $1", [adminEmail])).id;
  const fatimetou = (await one("select id from work.person where email = 'fatimetou.admin@bumex.mr'")).id;

  // their home floor is Advisory (the timesheet books in the home floor; the profile's floor is locked by a trigger: in
  // this throwaway database, the superuser sets it with the triggers off)
  await q("begin");
  await q("set local session_replication_role = replica");
  await q("update work.person set entity_code = $1, job_title = 'Associé gérant', weekly_capacity_hours = 40 where id = $2", [office.code, admin]);
  await q("commit");

  await q("begin");
  try {
    await q("select erp.open_system_session('docs-seed')");

    // a mission of their own, and a place on the team of the floor's main one
    await q(
      `insert into erp.engagement (id, entity_id, client_id, owner_id, name, code, project_kind, status, start_date, deadline, fee_type, fixed_fee, budget_hours, description, priority)
       values ($1, $2, $3, $4, 'Revue des procédures internes', null, 'client_mission', 'active', '2026-11-02', '2026-12-18', 'fixed', 750000, 90, 'Revue des processus achats et paiements', 'medium')`,
      [WORK.mission, E, office.clients.oasis, admin],
    );
    await q("insert into erp.engagement_staff (engagement_id, user_id, role) values ($1, $2, 'employee'), ($3, $4, 'manager')", [WORK.mission, P.yacoub, M.diag, admin]);

    // the board: a "Bloqué" stage after "En cours"; going back or reopening asks a reason; "En revue" asks an estimate
    const board = await one("select stages from work.floor_board where entity_id = $1", [E]);
    const stages = [];
    for (const s of board.stages) {
      if (s.category === "review" && !s.is_completed) stages.push({ ...s, force_estimate: true });
      else stages.push(s);
      if (s.category === "in_progress" && !s.is_completed) stages.push({ id: "blocked", name: "Bloqué", category: "blocked", is_default: false, is_completed: false, force_estimate: false });
    }
    await q("update work.floor_board set stages = work.floor_stages($2::jsonb), allow_backward = true, allow_skip_forward = true, allow_reopen = true, require_reason = true where entity_id = $1", [E, JSON.stringify(stages)]);
    await q("update erp.task set status = 'blocked', stage_id = 'blocked' where id = $1", [T.t6]);

    // the floor's tickets: labels, a description, the administrator reports the one in review
    await q("update erp.task set labels = '{\"états financiers\"}', notes = $2 where id = $1", [T.t1, "Retraiter les comptes 2023 à 2025 pour le diagnostic :\n\n- normaliser les éléments non récurrents ;\n- isoler les loyers (IFRS 16) ;\n- rapprocher les annexes du bilan.\n\nLivrable : un tableau de synthèse par exercice."]);
    await q("update erp.task set labels = '{trésorerie}' where id = $1", [T.t3]);
    await q("update erp.task set reporter_id = $2 where id = $1", [T.t5, admin]);

    const ticket = (tid, m, title, more) =>
      q(
        `insert into erp.task (id, entity_id, engagement_id, title, assignee_id, reporter_id, status, stage_id, priority, type, due_date, estimated_hours, labels, notes)
         values ($1, $2, $3, $4, $5, $6, $7, $7, $8, $9, $10, $11, $12, $13)`,
        [tid, E, m, title, more.assignee ?? null, more.reporter, more.status, more.priority ?? "medium", more.type ?? "task", more.due ?? null, more.hours ?? null, more.labels ?? [], more.notes ?? null],
      );
    await ticket(W.bfr, M.diag, "Revoir le modèle de besoin en fonds de roulement", { assignee: admin, reporter: P.aissata, status: "todo", priority: "high", due: "2026-12-03", hours: 8, labels: ["bfr", "modèle"], notes: "Reprendre les rotations clients et fournisseurs à partir de la balance âgée." });
    await ticket(W.stock, M.diag, "Corriger l'écart de stock 2025", { assignee: admin, reporter: P.brahim, status: "todo", priority: "urgent", type: "bug", due: "2026-11-25", hours: 3, labels: ["stocks"] });
    await ticket(W.board, M.diag, "Note de synthèse pour le conseil d'administration", { assignee: admin, reporter: P.aissata, status: "todo", type: "client_request", due: "2026-12-12", labels: ["conseil"] });
    await ticket(W.purchases, WORK.mission, "Cartographier le processus achats", { assignee: P.yacoub, reporter: admin, status: "in_progress", priority: "high", due: "2026-11-24", hours: 10 });
    await ticket(W.controls, WORK.mission, "Tester les contrôles de paiement", { reporter: admin, status: "todo", due: "2026-12-09" });
    await ticket(W.mail, M.diag, "Attestation de solde fournisseur pour l'audit", { assignee: admin, reporter: admin, status: "todo", type: "client_request", due: "2026-12-04", hours: 1 });

    // a sub-task of theirs on T1, a link (T3 blocks T6), a comment that mentions them
    await q("insert into work.subtask (id, task_id, title, is_done, assignee_id, position, due_date, created_by) values ($1, $2, 'Rapprocher les annexes du bilan', false, $3, 3, '2026-12-01', $4)", [n(221), T.t1, admin, P.brahim]);
    await q("insert into work.task_link (from_task, to_task, kind, created_by) values ($1, $2, 'blocks', $3), ($4, $5, 'blocks', $3)", [T.t3, T.t6, P.brahim, T.t1, T.t4]);
    await q("insert into work.comment (id, subject_type, subject_id, author_id, body, is_internal) values ($1, 'ticket', $2, $3, $4, true)", [n(231), T.t1, P.coumba, "@El Havedh Mohamed Saleh pouvez-vous valider la méthode de retraitement des loyers avant que je termine 2025 ?"]);
    await q("update work.notification set title = 'You were mentioned', body = 'You were mentioned in a comment on this ticket.', is_read = false where user_id = $1 and type = 'mention'", [admin]);

    // the ticket made from an e-mail (lib/mail): the message kept with it, the history line that says so
    await q(
      `insert into work.mail_message (internet_message_id, person_id, graph_id, from_name, from_address, subject, received_at, status, ticket_id, body_text)
       values ('<docs-0001@atlas.example>', $1, 'docs-graph-0001', 'Directeur financier · Atlas Énergie', 'daf@atlas.example', 'Attestation de solde fournisseur', '2026-11-27T08:42:00Z', 'ticket', $2, $3)`,
      [admin, W.mail, "Bonjour,\n\nNos commissaires aux comptes demandent une attestation du solde de notre compte fournisseur chez vous au 30 novembre.\nPourriez-vous nous l'adresser d'ici le 4 décembre ?\n\nCordialement,\nLe directeur financier"],
    );
    await q(
      `insert into work.activity (id, user_id, action, subject_type, subject_id, metadata, entity_code)
       values ($1, $2, 'Created ticket Attestation de solde fournisseur pour l''audit from an e-mail', 'task', $3, $4, $5)`,
      [n(241), admin, W.mail, JSON.stringify({ kind: "create", source: "email", from: "Directeur financier · Atlas Énergie <daf@atlas.example>" }), office.code],
    );

    // the hours: the administrator's week of 23 November, on tickets and
    // missions; their week of 16 November, returned; the team's weeks in every state
    const hours = [
      [admin, M.diag, "2026-11-23", 180, "Revoir le modèle de besoin en fonds de roulement", W.bfr],
      [admin, M.diag, "2026-11-24", 120, "Revoir le modèle de besoin en fonds de roulement", W.bfr],
      [admin, M.diag, "2026-11-24", 90, "Corriger l'écart de stock 2025", W.stock],
      [admin, M.diag, "2026-11-25", 60, "Réunions client", null],
      [admin, M.diag, "2026-11-26", 120, "Corriger l'écart de stock 2025", W.stock],
      [admin, WORK.mission, "2026-11-26", 150, "Cartographie des processus", null],
      [admin, M.diag, "2026-11-27", 240, "Revoir le modèle de besoin en fonds de roulement", W.bfr],
      [admin, M.diag, "2026-11-16", 240, "Réunions client", null],
      [admin, WORK.mission, "2026-11-17", 300, "Cartographie des processus", null],
      [admin, M.diag, "2026-11-18", 360, "Analyse financière", null],
      [P.yacoub, M.valuation, "2026-11-09", 420, "Modélisation", null], [P.yacoub, M.diag, "2026-11-10", 420, "Analyse financière", null], [P.yacoub, M.valuation, "2026-11-12", 300, "Modélisation", null],
      [P.brahim, M.tax, "2026-11-16", 300, "Lettre de mission", null], [P.brahim, M.valuation, "2026-11-17", 240, "Modélisation", null],
    ];
    let k = 300;
    for (const [u, m, day, minutes, mission, task] of hours) {
      await q("insert into erp.time_entry (id, entity_id, engagement_id, user_id, work_date, minutes, mission, task_id) values ($1, $2, $3, $4, $5, $6, $7, $8)", [n(k++), E, m, u, day, minutes, mission, task]);
    }
    await q("insert into work.mission_favorite (user_id, engagement_id, mission, entity_id) values ($1, $2, 'Réunions client', $3)", [admin, M.diag, E]);

    const week = async (user, monday, status, submitted, review) => {
      await q("insert into work.timesheet_week (user_id, week_start, entity_id, status, submitted_at) values ($1, $2, $3, 'submitted', $4)", [user, monday, E, submitted]);
      if (status !== "submitted") await q("update work.timesheet_week set status = $3, reviewed_at = $4, reviewed_by = $5, review_note = $6 where user_id = $1 and week_start = $2", [user, monday, status, review.at, review.by, review.note ?? null]);
      // the events name who did it (the seed's session is nobody)
      await q("update work.timesheet_week_event set actor_id = $3 where user_id = $1 and week_start = $2 and status = 'submitted'", [user, monday, user]);
      if (review) await q("update work.timesheet_week_event set actor_id = $4, created_at = $5 where user_id = $1 and week_start = $2 and status = $3", [user, monday, status, review.by, review.at]);
    };
    await week(admin, "2026-11-16", "returned", "2026-11-20T17:10:00Z", { at: "2026-11-21T09:05:00Z", by: fatimetou, note: "Il manque le jeudi 19 et le vendredi 20 : complétez puis renvoyez." });
    await week(P.yacoub, "2026-11-09", "submitted", "2026-11-13T18:00:00Z");
    await week(P.yacoub, "2026-11-23", "submitted", "2026-11-27T18:20:00Z");
    await week(P.brahim, "2026-11-16", "returned", "2026-11-20T16:00:00Z", { at: "2026-11-23T08:30:00Z", by: P.aissata, note: "Le temps de la lettre de mission va sur l'accompagnement fiscal 2027, pas sur la valorisation." });
    for (const monday of ["2026-10-26", "2026-11-02", "2026-11-09"]) await week(P.coumba, monday, "approved", `${monday}T18:00:00Z`, { at: `${monday}T20:00:00Z`, by: P.brahim });
    await week(P.yacoub, "2026-11-02", "approved", "2026-11-06T18:00:00Z", { at: "2026-11-07T09:00:00Z", by: P.brahim });

    // the history lines the seed's own changes wrote (nobody's: "Système") go to the ticket's reporter
    await q(
      `update work.activity a set user_id = coalesce(t.reporter_id, t.assignee_id)
         from erp.task t where a.subject_type = 'task' and a.subject_id = t.id::text and a.user_id is null and t.entity_id = $1`,
      [E],
    );

    await q("commit");
  } catch (error) {
    await q("rollback").catch(() => undefined);
    throw error;
  }

  // through the app, as the administrator: their BFR ticket started (a history line, a ticket they moved: "recent")
  const moved = await act(ME, "moveTicketStageAction", { args: [W.bfr, { stageId: "in_progress" }] });
  if (moved && moved.ok === false) console.log(`  · moveTicketStageAction: ${moved.error ?? JSON.stringify(moved).slice(0, 200)}`);
}
