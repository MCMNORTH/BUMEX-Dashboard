// BUMEX Vanguard on the real schema (every migration, on PGlite), the way production runs it: each change is made
// by the engine in the "browser" (record), then replayed and written by the "server" in the person's ERP session
// (erp_app, row-level security, the guards), and the state read again.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

import { resolveErpModules } from "@/lib/erp/config";
import type { ErpTransaction } from "@/lib/erp/db";
import { DomainError, groupFigures, withIdSource, type DraftInput, type State } from "@/lib/erp/engine";
import { testFloorBooks } from "@/lib/erp/test-floor";
import { vanguardCommands } from "@/lib/erp/vanguard/commands";
import * as throttle from "@/lib/auth/throttle";
import * as domain from "@/lib/erp/vanguard/domain";
import { vanguardErrorMessage } from "@/lib/erp/vanguard/errors";
import { loadVanguardState, syncVanguardState, type VanguardMarks, type VanguardPerson } from "@/lib/erp/vanguard/load";
import { record, type VanguardChange } from "@/lib/erp/vanguard/record";
import { ReplayError } from "@/lib/erp/vanguard/replay";
import { applyVanguardChange, saveVanguardChange } from "@/lib/erp/vanguard/save";
import { visibleState } from "@/lib/erp/vanguard/visible";
import { mergeWork } from "@/lib/erp/vanguard/work-merge";
import { readInvoiceByLink, readInvoiceLink } from "@/lib/erp/invoice-link";
import { storedAccess } from "@/lib/erp/permissions";
import type { BumexEntityCode } from "@/types/entity";
import type { ErpAccess, ErpEntityModules, ErpModuleKey, ErpRole } from "@/types/erp";

const migrations = join(process.cwd(), "db/erp/migrations");
let db: PGlite;
const tx: ErpTransaction = {
  query: async <T,>(sql: string, params?: unknown[]) => (await db.query(sql, params as never[])).rows as T[],
  run: async (sql: string, params?: unknown[]) => (await db.query(sql, params as never[])).affectedRows ?? 0,
};

const people: VanguardPerson[] = [
  { id: "awa", name: "Awa Associée", email: "awa@bumex.mr", entityCode: "bumex_audit", active: true, present: true },
  { id: "aicha", name: "Aïcha Comptable", email: "aicha@bumex.mr", entityCode: "bumex_audit", active: true, present: false },
  { id: "sidi", name: "Sidi Collaborateur", email: "sidi@bumex.mr", entityCode: "bumex_audit", active: true, present: true },
  { id: "gone", name: "Ancien", email: "old@bumex.mr", entityCode: "bumex_audit", active: false, present: false },
  { id: "adm", name: "Admin ERP", email: "adm@bumex.mr", entityCode: "bumex_holding", active: true, present: true },
  { id: "nouveau", name: "Nouvelle Recrue", email: "nouveau@bumex.mr", entityCode: "bumex_sa", active: true, present: true },
  { id: "mariem", name: "Mariem Sow", email: "mariem@bumex.mr", entityCode: "bumex_audit", active: true, present: true },
  { id: "moussa", name: "Moussa Comptable", email: "moussa@bumex.mr", entityCode: "bumex_maroc", active: true, present: true },
];
// role, entities (null = all), modules (null = the role's), the entities whose modules differ (0009)
const grants: Record<string, [ErpRole, string[] | null, ErpModuleKey[] | null, ErpEntityModules?]> = {
  awa: ["partner", null, null],
  aicha: ["accountant", ["bumex_audit"], null],
  sidi: ["staff", ["bumex_audit"], ["accounting"]],
  adm: ["admin", null, null],
  moussa: ["accountant", ["bumex_audit", "bumex_it"], null, { bumex_it: ["archives"] }],
};
const accessOf = (uid: string): ErpAccess => {
  const [role, entityCodes, modules, entityModules] = grants[uid];
  return { role, entityCodes: entityCodes as ErpAccess["entityCodes"], modules: resolveErpModules(role, modules), entityModules: entityModules ?? {}, managesAccess: false, view3d: false, testFloor: false };
};
const who = (uid: string) => ({ id: uid, name: people.find((p) => p.id === uid)!.name });

// test: the session in test mode (0013), as the app opens it on the test floor
async function as<T>(uid: string, work: () => Promise<T>, test = false): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role erp_app");
    await db.query(test ? "select erp.open_session($1, true)" : "select erp.open_session($1)", [uid]);
    const out = await work();
    await db.exec("commit");
    return out;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}

// The server's own work (and the Missions room's, written here directly): every entity, the actor recorded.
async function asSystem<T>(work: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role erp_app");
    await db.query("select erp.open_system_session('test')");
    const out = await work();
    await db.exec("commit");
    return out;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}

const load = (uid: string) => as(uid, () => loadVanguardState(tx, who(uid), accessOf(uid), people));
const send = (uid: string, change: VanguardChange) => as(uid, () => applyVanguardChange(tx, who(uid), accessOf(uid), people, change));

// What the store does: the engine runs on the person's state (recorded), then the server replays and saves it.
async function change<R>(uid: string, run: (state: State) => R) {
  const { state } = await load(uid);
  const { result, change } = record(state, run);
  if (!change) throw new Error("nothing recorded");
  return { browser: result, change, ...(await send(uid, change)) };
}

let audit: string;
let it_: string;
const auditOf = (s: State) => ({
  accounts: s.accounts.filter((a) => a.entityId === audit),
  journals: s.journals.filter((j) => j.entityId === audit),
  entries: s.entries.filter((e) => e.entityId === audit),
});

// A two-line entry of BUMEX Audit in March 2026 (rent paid from the bank).
const draft = (s: State, amount = 150000): DraftInput => {
  const account = (code: string) => s.accounts.find((a) => a.entityId === audit && a.code === code)!.id;
  return {
    entityId: audit,
    journalId: s.journals.find((j) => j.entityId === audit && j.code === "OD")!.id,
    date: "2026-03-15",
    description: "Loyer de mars",
    currency: "MRU",
    lines: [
      { accountId: account("620000"), description: "Loyer", debitTxn: amount, creditTxn: 0 },
      { accountId: account("550100"), description: "Banque", debitTxn: 0, creditTxn: amount },
    ],
  };
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readdirSync(migrations).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(join(migrations, f), "utf8")).join("\n"));
  for (const p of people) {
    await db.query("insert into work.person (id, email, full_name, entity_code) values ($1, $2, $3, $4)", [p.id, p.email, p.name, p.entityCode]);
  }
  for (const [uid, [role, codes, modules, entityModules]] of Object.entries(grants)) {
    await db.query("insert into erp.user_access (user_id, erp_role, entity_codes, modules, entity_modules, granted_by) values ($1, $2, $3, $4, $5, 'test')", [uid, role, codes, modules, entityModules ?? null]);
  }
  const rows = (await db.query<{ id: string; code: string }>("select id, code from erp.entity")).rows;
  audit = rows.find((r) => r.code === "bumex_audit")!.id;
  it_ = rows.find((r) => r.code === "bumex_it")!.id;
});

describe("recording in the browser", () => {
  it("wraps every engine change the screens make, and only those", () => {
    for (const name of Object.keys(vanguardCommands) as (keyof typeof vanguardCommands)[]) {
      expect(typeof domain[name]).toBe("function");
      expect(domain[name]).not.toBe(vanguardCommands[name]);
    }
    expect(domain.signInAs).toBeTypeOf("function");
    expect("signInAs" in vanguardCommands).toBe(false);
  });

  it("refuses a change that does not go through the engine", async () => {
    const { state } = await load("awa");
    expect(() => record(state, (s) => ({ ...s, today: "2000-01-01" }))).toThrow(/ne passe pas par le moteur/);
    expect(record(state, (s) => s).change).toBeNull();
  });
});

describe("the state read from the database", () => {
  it("lists every floor, with the ERP team's codes and BUMEX One's people", async () => {
    const { state } = await load("aicha");
    expect(state.entities.map((e) => e.code)).toEqual(["HOLD", "SA", "AUD", "ADV", "MAU", "AVO", "IT", "MAR"]);
    const aud = state.entities.find((e) => e.code === "AUD")!;
    expect([aud.staffTotal, aud.staffPresent]).toEqual([4, 3]); // "gone" is inactive in BUMEX One
    expect(state.session).toMatchObject({ userId: "aicha", role: "accountant", entityIds: [audit] });
    expect(state.session.modules).toEqual(expect.arrayContaining(["accounting", "reports", "missions", "tasks"]));
    expect(state.users.map((u) => u.id)).toEqual(["aicha"]);
    expect((await load("awa")).state.users.map((u) => u.id)).toEqual(["awa"]); // the list is the access administrator's
  });
});

describe("changes made in Vanguard", () => {
  it("a partner sets up the chart from the template: the database keeps the browser's ids", async () => {
    const { browser, state } = await change("awa", (s) => domain.applyChartTemplate(s, audit, "PCM", "replace"));
    const made = auditOf(browser[0]);
    const saved = auditOf(state);
    expect(saved.accounts.length).toBeGreaterThan(90);
    expect(saved.journals.map((j) => j.code).sort()).toEqual(["AC", "BQ", "CA", "CL", "IM", "OD", "VT"]);
    expect(new Set(saved.journals.map((j) => j.id))).toEqual(new Set(made.journals.map((j) => j.id)));
    expect(new Set(saved.accounts.map((a) => a.id))).toEqual(new Set(made.accounts.map((a) => a.id)));
    expect(state.mappings.filter((m) => m.entityId === audit).length).toBeGreaterThan(50);
    expect(state.taxCodes.filter((t) => t.entityId === audit)).toHaveLength(7);
    expect(state.taxRules.filter((t) => t.entityId === audit)).toHaveLength(5);
    expect(state.bankRules.filter((r) => r.entityId === audit)).toHaveLength(4);
  });

  it("an accountant opens 2026 (twelve periods)", async () => {
    const { state } = await change("aicha", (s) => domain.createFiscalYear(s, audit, 2026));
    const fy = state.fiscalYears.find((f) => f.entityId === audit && f.label === "2026")!;
    expect(state.periods.filter((p) => p.fiscalYearId === fy.id)).toHaveLength(12);
  });

  it("an accountant saves and posts in one go: the database numbers, chains and seals the entry", async () => {
    const { browser, state, chainBreaks } = await change("aicha", (s) => {
      const [s1, e] = domain.createDraft(s, draft(s));
      return domain.postEntry(s1, e.id);
    });
    const id = browser[1].id;
    const entry = state.entries.find((e) => e.id === id)!;
    expect(entry).toMatchObject({ status: "posted", entryNo: 1, chainSeq: 1, prevHash: "", postedBy: "aicha" });
    expect(entry.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(entry.lines.map((l) => [l.debit, l.credit])).toEqual([[150000, 0], [0, 150000]]);
    expect(chainBreaks).toEqual([]);
    expect(domain.verifyChain(state, audit, entry.journalId).every((c) => c.ok)).toBe(true);
  });

  it("an accountant reverses it: a second entry, the first marked reversed", async () => {
    const { state } = await load("aicha");
    const original = auditOf(state).entries.find((e) => e.status === "posted")!;
    const saved = (await change("aicha", (s) => domain.reverseEntry(s, original.id, "2026-03-20", "erreur de compte"))).state;
    const reversal = saved.entries.find((e) => e.reversalOfId === original.id)!;
    expect(reversal).toMatchObject({ status: "posted", entryNo: 2, chainSeq: 2 });
    expect(saved.entries.find((e) => e.id === original.id)).toMatchObject({ status: "reversed", reversedById: reversal.id });
  });

  it("drafts are edited and deleted; posted entries are not", async () => {
    const created = await change("aicha", (s) => domain.createDraft(s, draft(s, 1000)));
    const id = created.browser[1].id;
    const edited = await change("aicha", (s) => domain.updateDraft(s, id, { description: "Loyer corrigé", lines: draft(s, 2000).lines }));
    expect(edited.state.entries.find((e) => e.id === id)).toMatchObject({ status: "draft", description: "Loyer corrigé" });
    expect(edited.state.entries.find((e) => e.id === id)!.lines[0].debit).toBe(2000);
    const removed = await change("aicha", (s) => domain.deleteDraft(s, id));
    expect(removed.state.entries.some((e) => e.id === id)).toBe(false);
  });

  // ticket of 2026-11-26: such an entry was shown « enregistré », then refused by the database ("The change could not be saved.")
  it("a manual entry without its currency, rate or amounts in currency is saved and posted in the entity's", async () => {
    const { browser, state } = await change("aicha", (s) => {
      const d = draft(s, 3000);
      const lines = d.lines.map((l) => ({ accountId: l.accountId, description: l.description, debit: l.debitTxn || undefined, credit: l.creditTxn || undefined }));
      const [s1, e] = domain.createDraft(s, { entityId: d.entityId, journalId: d.journalId, date: d.date, description: "OD sans devise", lines } as DraftInput);
      return domain.postEntry(s1, e.id);
    });
    const entry = state.entries.find((e) => e.id === browser[1].id)!;
    expect(entry).toMatchObject({ status: "posted", currency: "MRU", fxRate: 1 });
    expect(entry.lines.map((l) => [l.currency, l.fxRate, l.debitTxn, l.creditTxn, l.debit, l.credit])).toEqual([["MRU", 1, 3000, 0, 3000, 0], ["MRU", 1, 0, 3000, 0, 3000]]);
  });
});

describe("what the server refuses", () => {
  const forged = (calls: VanguardChange["calls"]): VanguardChange => ({ calls, result: calls.length });

  it("a staff member cannot post, even with a change made by hand", async () => {
    const { state } = await load("sidi");
    const id = crypto.randomUUID();
    const input = draft(state);
    const attempt = send("sidi", forged([{ name: "createDraft", input: 0, args: [input], ids: [id] }, { name: "postEntry", input: 1, args: [id], ids: [] }]));
    await expect(attempt).rejects.toBeInstanceOf(DomainError);
    await expect(attempt).rejects.toThrow(/rôle/);
  });

  it("only the engine's changes, with new ids", async () => {
    const { state } = await load("awa");
    await expect(send("awa", forged([{ name: "signInAs", input: 0, args: ["x"], ids: [] }]))).rejects.toBeInstanceOf(ReplayError);
    const taken = state.accounts.find((a) => a.entityId === audit)!.id;
    await expect(send("awa", forged([{ name: "addAccount", input: 0, args: [audit, "6281", "Divers", "expense"], ids: [taken] }]))).rejects.toThrow(/Identifiant refusé/);
    await expect(send("awa", forged([{ name: "addAccount", input: 0, args: [audit, "6281", "Divers", "expense"], ids: ["acc_00001"] }]))).rejects.toThrow(/Identifiant refusé/);
  });

  it("a room the person may not open refuses its changes", async () => {
    const { state } = await load("sidi");
    expect(state.session.modules).not.toContain("tax");
    const attempt = send("sidi", forged([{ name: "addTaxCode", input: 0, args: [{ entityId: audit, code: "X", nameFr: "X", kind: "vat", rate: 0.1 }], ids: [crypto.randomUUID()] }]));
    await expect(attempt).rejects.toThrow(/pas ouvert à votre accès/);
  });

  it("an entity the person does not see stays closed (the replay, before row-level security: bumex-one.test.mjs)", async () => {
    const attempt = send("aicha", forged([{ name: "createFiscalYear", input: 0, args: [it_, 2026], ids: Array.from({ length: 13 }, () => crypto.randomUUID()) }]));
    const error = await attempt.catch((e: unknown) => e);
    expect(vanguardErrorMessage(error, "fr")).toBe("Ce module n'est pas ouvert à votre accès sur cette entité.");
  });

  it("an entry the database would refuse is refused by the replay, in words (ticket of 2026-11-26)", async () => {
    const { state } = await load("aicha");
    const refusal = (input: DraftInput) => send("aicha", forged([{ name: "createDraft", input: 0, args: [input], ids: [crypto.randomUUID()] }])).catch((e: unknown) => e);
    const foreign = await refusal({ ...draft(state), currency: "EUR" });
    expect(foreign).toBeInstanceOf(DomainError);
    expect(vanguardErrorMessage(foreign, "fr")).toBe("Cours de change requis pour une écriture en EUR");
    const both = await refusal({ ...draft(state), lines: [{ ...draft(state).lines[0], creditTxn: 10 }, draft(state).lines[1]] });
    expect(vanguardErrorMessage(both, "fr")).toBe("Ligne 1 : débit et crédit sur la même ligne");
    // what the engine let through all the same: a reason, never the bare « could not be saved »
    const notNull = Object.assign(new Error('null value in column "currency" of relation "journal_entry" violates not-null constraint'), { code: "23502" });
    expect(vanguardErrorMessage(notNull, "fr")).toBe("Une donnée obligatoire manque : rien n'a été enregistré.");
    expect(vanguardErrorMessage(notNull, "en")).toBe("A required value is missing: nothing was saved.");
  });

  it("a period locked by a partner refuses a posting checked by the database too", async () => {
    const { state } = await load("awa");
    const march = state.periods.find((p) => p.entityId === audit && p.start === "2026-03-01")!;
    const locked = (await change("awa", (s) => domain.setPeriodStatus(s, march.id, "locked"))).state;
    expect(locked.periods.find((p) => p.id === march.id)).toMatchObject({ status: "locked", lockedBy: "awa" });
    // the engine refuses first; the database refuses a change made by hand as well
    const id = crypto.randomUUID();
    const attempt = send("aicha", forged([{ name: "createDraft", input: 0, args: [draft(locked)], ids: [id] }, { name: "postEntry", input: 1, args: [id], ids: [] }]));
    await expect(attempt).rejects.toThrow(/verrouillée/);
  });
});

describe("deletions", () => {
  it("an accountant asks, a partner approves, the account goes", async () => {
    const added = await change("aicha", (s) => domain.addAccount(s, audit, "6288", "Divers à supprimer", "expense"));
    const account = added.state.accounts.find((a) => a.entityId === audit && a.code === "628800")!;
    const asked = await change("aicha", (s) => domain.requestDeletion(s, { table: "account", rowId: account.id, label: "628800", reason: "créé par erreur", entityId: audit }));
    const request = asked.state.deletionRequests.find((r) => r.rowId === account.id)!;
    expect(request).toMatchObject({ status: "pending", requestedBy: "aicha", requestedByName: "Aïcha Comptable" });
    const decided = await change("awa", (s) => domain.decideDeletion(s, request.id, "approved"));
    expect(decided.state.accounts.some((a) => a.id === account.id)).toBe(false);
    expect(decided.state.deletionRequests.find((r) => r.id === request.id)).toMatchObject({ status: "approved", decidedBy: "awa" });
    expect(decided.state.auditLog.some((a) => a.table === "account" && a.action === "D")).toBe(true);
  });
});

describe("the modules", () => {
  const account = (s: State, code: string) => s.accounts.find((a) => a.entityId === audit && a.code === code)!.id;
  const journal = (s: State, code: string) => s.journals.find((j) => j.entityId === audit && j.code === code)!.id;
  let customer: string;
  let bank: string;
  let employee: string;
  let engagement: string;

  it("exchange rates (Réglages › Taux de change): entered, imported in one statement, corrected, deleted; a staff member cannot", async () => {
    const set = await change("awa", (s) => domain.setFxRate(s, { date: "2023-12-29", from: "EUR", to: "MRU", rate: 43.6624696, source: "BCM" }));
    expect(set.state.fxRates).toContainEqual({ date: "2023-12-29", from: "EUR", to: "MRU", rate: 43.6624696, source: "BCM" });
    // a year of BCM rates: every working day of 2024, EUR and USD
    const days: string[] = [];
    for (let d = new Date(Date.UTC(2024, 0, 2)); d.getUTCFullYear() === 2024; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) days.push(d.toISOString().slice(0, 10));
    const rows = days.flatMap((date, i) => [{ date, from: "EUR" as const, to: "MRU" as const, rate: 43 - i / 1000 }, { date, from: "USD" as const, to: "MRU" as const, rate: 39.2 + i / 2000 }]);
    const imported = await change("awa", (s) => domain.importFxRates(s, rows, "BCM"));
    expect(imported.browser[1]).toMatchObject({ added: rows.length, replaced: 0 });
    const stored = await asSystem(() => tx.query<{ n: number }>("select count(*)::int as n from erp.fx_rate where rate_date between '2024-01-01' and '2024-12-31'"));
    expect(stored[0].n).toBe(rows.length);
    expect(imported.state.fxRates.filter((r) => r.date.startsWith("2024"))).toHaveLength(rows.length);
    // corrected, then deleted (no entry used it)
    const fixed = await change("awa", (s) => domain.setFxRate(s, { date: "2024-05-29", from: "EUR", to: "MRU", rate: 40.9, source: "BCM" }));
    expect(fixed.state.fxRates.find((r) => r.date === "2024-05-29" && r.from === "EUR")!.rate).toBe(40.9);
    const removed = await change("awa", (s) => domain.deleteFxRate(s, { date: "2024-05-29", from: "USD", to: "MRU" }));
    expect(removed.state.fxRates.some((r) => r.date === "2024-05-29" && r.from === "USD")).toBe(false);
    expect(domain.fxRate(removed.state, "USD", "MRU", "2024-05-29")).toBe(removed.state.fxRates.find((r) => r.date === "2024-05-28" && r.from === "USD")!.rate);
    await expect(change("sidi", (s) => domain.setFxRate(s, { date: "2024-06-03", from: "EUR", to: "MRU", rate: 41 }))).rejects.toThrow();
  });

  it("clients: a customer with its auxiliary account, an invoice validated, numbered and posted, then paid", async () => {
    const created = await change("aicha", (s) => domain.addCustomer(s, { entityId: audit, name: "SNIM", regime: "standard", country: "MR", defaultCurrency: "MRU", paymentTermsDays: 30 }));
    const c = created.state.customers.find((x) => x.name === "SNIM")!;
    customer = c.id;
    expect(c.code).toBe("C001");
    expect(created.state.accounts.find((a) => a.id === c.arAccountId)).toMatchObject({ code: "C001", isAuxiliary: true, requiresCustomer: true });

    const banked = await change("aicha", (s) => domain.addBankAccount(s, { entityId: audit, name: "BNM compte MRU", bankName: "BNM", currency: "MRU", glAccountId: account(s, "550100"), journalId: journal(s, "BQ") }));
    bank = banked.state.bankAccounts.find((b) => b.name === "BNM compte MRU")!.id;

    const invoiced = await change("aicha", (s) => {
      const [s1, inv] = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-05-12", currency: "MRU", lines: [{ description: "Audit légal 2025", quantity: 1, unitPrice: 450000, serviceCategory: "AUDIT" }] });
      return domain.postInvoice(s1, inv.id);
    });
    const invoice = invoiced.state.salesInvoices.find((i) => i.customerId === customer)!;
    expect(invoice).toMatchObject({ number: "IN2605-0001", totalHt: 450000 });
    expect(invoice.lines[0]).toMatchObject({ serviceCategory: "AUDIT", lineHt: 450000 });
    const posted = invoiced.state.entries.find((e) => e.id === invoice.journalEntryId)!;
    expect(posted).toMatchObject({ status: "posted", sourceType: "sales_invoice" });
    expect(posted.entryNo).toBeGreaterThan(0);

    const paid = await change("aicha", (s) => domain.recordPayment(s, { entityId: audit, customerId: customer, date: "2026-05-20", currency: "MRU", amountTxn: invoice.netPayable, bankAccountId: bank, invoiceId: invoice.id }));
    expect(paid.state.salesInvoices.find((i) => i.id === invoice.id)!.amountPaidTxn).toBe(invoice.netPayable);
    expect(paid.state.customerPayments).toHaveLength(1);
    expect(paid.state.allocations).toMatchObject([{ invoiceId: invoice.id, amountTxn: invoice.netPayable }]);

    // the next invoice takes the next number: the counter is kept in the database
    const second = await change("aicha", (s) => {
      const [s1, inv] = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-05-28", currency: "MRU", lines: [{ description: "Conseil", quantity: 2, unitPrice: 50000, serviceCategory: "ADVISORY" }] });
      return domain.postInvoice(s1, inv.id);
    });
    expect(second.state.salesInvoices.map((i) => i.number).sort()).toEqual(["IN2605-0001", "IN2605-0002"]);

    const credited = await change("aicha", (s) => domain.createCreditNote(s, second.browser[1].id, "remise commerciale", "2026-05-30"));
    expect(credited.state.creditNotes[0]).toMatchObject({ number: "AV2605-0001", status: "posted" });
    expect(credited.state.creditNotes[0].lines[0].serviceCategory).toBe("ADVISORY");

    // validating numbers and locks the invoice without an entry; posting it later books it under that number
    const validated = await change("aicha", (s) => {
      const [s1, inv] = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-05-29", currency: "MRU", lines: [{ description: "Fiscal", quantity: 1, unitPrice: 80000, serviceCategory: "TAX" }] });
      return domain.validateInvoice(s1, inv.id);
    });
    const third = validated.state.salesInvoices.find((i) => i.id === validated.browser[1].id)!;
    expect(third).toMatchObject({ status: "validated", number: "IN2605-0003" });
    expect(third.journalEntryId).toBeUndefined();
    const booked = await change("aicha", (s) => domain.postInvoice(s, third.id));
    const thirdPosted = booked.state.salesInvoices.find((i) => i.id === third.id)!;
    expect(thirdPosted).toMatchObject({ status: "posted", number: "IN2605-0003" });
    expect(booked.state.entries.find((e) => e.id === thirdPosted.journalEntryId)).toMatchObject({ status: "posted", sourceType: "sales_invoice" });

    // the invoice as printed (0018): the letterhead, the customer's address, a favourite bank with its BIC and holder,
    // and the invoice's link, read without signing in
    const headed = await change("aicha", (s) => domain.setEntityLetterhead(s, audit, { address: "301, Rue Cheikh Saad Bouh Kane\n BP : 7763 Nouakchott ", phone: "45 25 26 26", email: "audit@bumex.mr", capitalAmount: 5000000, capitalCurrency: "MRU" }));
    expect(headed.state.entities.find((e) => e.id === audit)).toMatchObject({ address: "301, Rue Cheikh Saad Bouh Kane\nBP : 7763 Nouakchott", phone: "45 25 26 26", email: "audit@bumex.mr", capitalAmount: 5000000, capitalCurrency: "MRU" });
    const addressed = await change("aicha", (s) => domain.updateCustomer(s, customer, { address: "Villa N° 538 Ksar 23-030\n538 Nouakchott" }));
    expect(addressed.state.customers.find((c) => c.id === customer)!.address).toBe("Villa N° 538 Ksar 23-030\n538 Nouakchott");
    const starred = await change("aicha", (s) => domain.updateBankAccount(s, bank, { favorite: true, accountHolder: "BUMEX AUDIT", bic: "biimmrmr" }));
    expect(starred.state.bankAccounts.find((b) => b.id === bank)).toMatchObject({ favorite: true, accountHolder: "BUMEX AUDIT", bic: "BIIMMRMR" });
    expect(domain.invoiceBankFor(starred.state, audit, "MRU")!.id).toBe(bank);

    const token = starred.state.salesInvoices.find((i) => i.id === third.id)!.publicToken!;
    expect(token).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Set(starred.state.salesInvoices.map((i) => i.publicToken)).size).toBe(starred.state.salesInvoices.length);
    const linked = await asSystem(() => readInvoiceByLink(tx, token));
    expect(linked!.data).toMatchObject({
      number: "IN2605-0003", status: "posted", currency: "MRU", totalHt: 80000,
      entity: { phone: "45 25 26 26", address: "301, Rue Cheikh Saad Bouh Kane\nBP : 7763 Nouakchott", capitalAmount: 5000000 },
      customer: { name: "SNIM", address: "Villa N° 538 Ksar 23-030\n538 Nouakchott" },
      bank: { bankName: "BNM", accountHolder: "BUMEX AUDIT", bic: "BIIMMRMR" },
    });
    expect(linked!.data.lines).toMatchObject([{ lineNo: 1, description: "Fiscal", quantity: 1, unitPrice: 80000, lineHt: 80000 }]);
    expect(await asSystem(() => readInvoiceByLink(tx, "00000000-0000-4000-8000-000000000000"))).toBeNull();
    expect(await asSystem(() => readInvoiceByLink(tx, "not-a-token"))).toBeNull();

    // a draft edited (lines rewritten, WHT taken off) and deleted by a partner, through the database (2026-11-17)
    const ras7 = starred.state.taxCodes.find((t) => t.entityId === audit && t.code === "RAS-7")!.id;
    const draftInput = { entityId: audit, customerId: customer, date: "2026-05-30", currency: "MRU" as const, lines: [{ description: "Brouillon", quantity: 1, unitPrice: 100000, serviceCategory: "AUDIT", withholdingCodeId: ras7 }] };
    const drafted = await change("aicha", (s) => domain.createInvoice(s, draftInput));
    const draftId = drafted.browser[1].id;
    expect(drafted.state.salesInvoices.find((i) => i.id === draftId)).toMatchObject({ status: "draft", withholdingAmount: 7000 });
    const edited = await change("aicha", (s) => domain.updateInvoice(s, draftId, { ...draftInput, withholdingCodeId: null, lines: [{ description: "Audit", quantity: 2, unitPrice: 60000, serviceCategory: "AUDIT" }, { description: "Conseil", quantity: 1, unitPrice: 5000, serviceCategory: "ADVISORY" }] }));
    expect(edited.state.salesInvoices.find((i) => i.id === draftId)).toMatchObject({ status: "draft", totalHt: 125000, withholdingAmount: 0, netPayable: 145000 });
    expect(edited.state.salesInvoices.find((i) => i.id === draftId)!.lines.map((l) => l.description)).toEqual(["Audit", "Conseil"]);
    const removed = await change("awa", (s) => domain.requestDeletion(s, { table: "sales_invoice", rowId: draftId, label: "Brouillon", reason: "erreur de saisie", entityId: audit }).state);
    expect(removed.state.salesInvoices.some((i) => i.id === draftId)).toBe(false);
    expect(await asSystem(() => tx.query("select 1 from erp.sales_invoice_line where invoice_id = $1", [draftId]))).toHaveLength(0);

    // the WHT per line (0019): kept on each line, the invoice's the total of the lines bearing it, on its public page too
    // (validated: a draft's page is not served, 2026-11-29)
    const mixed = await change("aicha", (s) => { const [s1, inv] = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-05-31", currency: "MRU", withholdingCodeId: null, lines: [
      { description: "Mission", quantity: 1, unitPrice: 100000, serviceCategory: "AUDIT", withholdingCodeId: ras7 },
      { description: "Débours", quantity: 1, unitPrice: 20000, serviceCategory: "AUDIT", withholdingCodeId: null },
    ] }); return domain.validateInvoice(s1, inv.id); });
    const mixedInv = mixed.state.salesInvoices.find((i) => i.id === mixed.browser[1].id)!;
    expect(mixedInv).toMatchObject({ withholdingAmount: 7000, withholdingCodeId: ras7 });
    expect(mixedInv.lines.map((l) => [l.withholdingCodeId ?? null, l.withholdingRate])).toEqual([[ras7, 0.07], [null, 0]]);
    expect((await asSystem(() => readInvoiceByLink(tx, mixedInv.publicToken!)))!.data.lines.map((l) => l.withholdingRate)).toEqual([0.07, 0]);
    // its notes (0019, Fiscalité › Mentions des factures): the WHT's, then each VAT code's that has one, both languages
    expect((await asSystem(() => readInvoiceByLink(tx, mixedInv.publicToken!)))!.data.notes).toEqual([{ fr: expect.stringContaining("Projet GTA"), en: expect.stringContaining("GTA Project") }]);
    const vat16 = mixedInv.lines[0].taxCodeId!;
    const noted = await change("aicha", (s) => domain.updateTaxCode(s, vat16, { legalMentionFr: "TVA 16 % facturée", legalMentionEn: "VAT 16 % charged" }));
    expect(noted.state.taxCodes.find((t) => t.id === vat16)).toMatchObject({ legalMentionFr: "TVA 16 % facturée", legalMentionEn: "VAT 16 % charged" });
    expect((await asSystem(() => readInvoiceByLink(tx, mixedInv.publicToken!)))!.data.notes!.map((n) => n.en)).toEqual([expect.stringContaining("GTA Project"), "VAT 16 % charged"]);
    // re-saved as read back (a line without WHT has no code): it keeps none (Sidaty, 2026-11-23)
    const resaved = await change("aicha", (s) => {
      const draft = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-05-31", currency: "MRU", lines: mixedInv.lines.map((l) => ({ description: l.description, quantity: l.quantity, unitPrice: l.unitPrice, serviceCategory: l.serviceCategory, withholdingCodeId: l.withholdingCodeId })) });
      return domain.updateInvoice(draft[0], draft[1].id, { entityId: audit, customerId: customer, date: "2026-05-31", currency: "MRU", withholdingCodeId: ras7, lines: draft[1].lines.map((l) => ({ description: l.description, quantity: l.quantity, unitPrice: l.unitPrice, serviceCategory: l.serviceCategory, withholdingCodeId: l.withholdingCodeId })) });
    });
    const resavedInv = resaved.state.salesInvoices.find((i) => i.id === resaved.browser[1].id)!;
    expect(resavedInv.withholdingAmount).toBe(7000);
    // a posted invoice from before 0019 has neither column on its lines: reading it (credit notes, revaluation) takes the
    // WHT it was posted with, computed on all its lines

    await asSystem(() => tx.query("update erp.sales_invoice_line set withholding_code_id = null, withholding_rate = null where invoice_id = $1", [mixedInv.id]));
    const reread = (await load("aicha")).state.salesInvoices.find((i) => i.id === mixedInv.id)!;
    expect(reread.lines.every((l) => l.withholdingRate === undefined && l.withholdingCodeId === undefined)).toBe(true);
    expect(domain.lineWithholdingRate(reread, reread.lines[1])).toBe(0.07);
  });

  it("bank: a statement imported, a fee booked by rule", async () => {
    const imported = await change("aicha", (s) => domain.importStatement(s, bank, [
      { date: "2026-05-31", amount: -2500, description: "FRAIS TENUE DE COMPTE MAI" },
      { date: "2026-05-31", amount: 15000, description: "VIREMENT CLIENT DIVERS" },
    ]));
    expect(imported.state.bankTransactions).toHaveLength(2);
    const fee = imported.state.bankTransactions.find((t) => t.amount === -2500)!;
    const booked = await change("aicha", (s) => domain.bookByRule(s, fee.id, "BANK_FEES"));
    const t = booked.state.bankTransactions.find((x) => x.id === fee.id)!;
    expect(t.status).toBe("booked");
    expect(booked.state.entries.find((e) => e.id === t.journalEntryId)).toMatchObject({ status: "posted" });
  });

  it("bank (0020): a rule on the label stored, a line split over two accounts, the rules applied at once", async () => {
    const fees = (s: State) => domain.mapped(s, audit, "BANK_FEES").id;
    const ruled = await change("aicha", (s) => domain.addBankRule(s, { entityId: audit, pattern: "CERTIFICATION CHEQUE", accountId: fees(s), label: "Certifications" }));
    const rule = ruled.state.bankRules.find((r) => !r.builtIn)!;
    expect(rule).toMatchObject({ entityId: audit, pattern: "CERTIFICATION CHEQUE", label: "Certifications", accountId: fees(ruled.state) });
    expect(ruled.state.bankRules.filter((r) => r.builtIn && r.entityId === audit).map((r) => r.mappingKey)).toEqual(["BANK_FEES", "BANK_INTEREST_EXPENSE", "BANK_INTEREST_INCOME", "TRANSFER"]);
    const imported = await change("aicha", (s) => domain.importStatement(s, bank, [
      { date: "2026-06-02", amount: -1200, description: "Certification chèque 0042" },
      { date: "2026-06-02", amount: -30000, description: "VIREMENT MULTIPLE" },
    ]));
    const cert = imported.state.bankTransactions.find((t) => t.amount === -1200)!;
    const multi = imported.state.bankTransactions.find((t) => t.amount === -30000)!;
    const applied = await change("aicha", (s) => domain.applyBankRules(s, bank));
    const certBooked = applied.state.bankTransactions.find((t) => t.id === cert.id)!;
    expect(certBooked.status).toBe("booked");
    expect(applied.state.entries.find((e) => e.id === certBooked.journalEntryId)).toMatchObject({ status: "posted", postingRule: "bank_assignment.v1" });
    expect(applied.state.bankTransactions.find((t) => t.id === multi.id)!.status).toBe("unmatched");
    const split = await change("aicha", (s) => domain.assignStatementLine(s, multi.id, [{ accountId: fees(s), amount: 10000 }, { accountId: account(s, "620000"), amount: 20000 }]));
    const t = split.state.bankTransactions.find((x) => x.id === multi.id)!;
    expect(t.status).toBe("booked");
    expect(split.state.entries.find((e) => e.id === t.journalEntryId)!.lines.map((l) => [l.debit, l.credit])).toEqual([[10000, 0], [20000, 0], [0, 30000]]);
    const changed = await change("aicha", (s) => domain.updateBankRule(s, rule.id!, { pattern: "CERTIF CHQ|CERTIFICATION CHEQUE", accountId: fees(s), bankAccountId: bank }));
    expect(changed.state.bankRules.find((r) => r.id === rule.id)).toMatchObject({ pattern: "CERTIF CHQ|CERTIFICATION CHEQUE", bankAccountId: bank });
    const gone = await change("aicha", (s) => domain.deleteBankRule(s, rule.id!));
    expect(gone.state.bankRules.some((r) => r.id === rule.id)).toBe(false);
  });

  it("Sidaty's corrections (0021): lettering later and unlettering, a small difference decided by the administrator, a line unmatched and deleted, the management rules, an empty year deleted", async () => {
    const exo = (s: State) => s.taxCodes.find((t) => t.entityId === audit && t.code === "EXO")!.id;
    const invoiceOf = async (amount: number) => {
      const made = await change("aicha", (s) => { const [s1, inv] = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-06-05", currency: "MRU", lines: [{ description: "Mission", quantity: 1, unitPrice: amount, serviceCategory: "AUDIT", taxCodeId: exo(s) }] }); return domain.postInvoice(s1, inv.id); });
      return made.browser[1].id as string;
    };
    // an invoice of 1 000 paid 999,99: the cent is the administrator's decision, nothing automatic
    const a = await invoiceOf(1000);
    const paid = await change("aicha", (s) => domain.recordPayment(s, { entityId: audit, customerId: customer, date: "2026-06-06", currency: "MRU", amountTxn: 999.99, bankAccountId: bank, invoiceId: a }));
    expect(paid.state.allocations.find((x) => x.invoiceId === a)!.label).toContain("→");
    expect(domain.settlementCandidates(paid.state, audit).some((c) => c.kind === "invoice" && c.invoice.id === a)).toBe(true);
    await expect(change("aicha", (s) => domain.settleInvoiceDifference(s, a))).rejects.toThrow();
    const settled = await change("adm", (s) => domain.settleInvoiceDifference(s, a, { date: "2026-06-06" }));
    expect(settled.state.salesInvoices.find((i) => i.id === a)).toMatchObject({ status: "paid", writeOffTxn: 0.01 });
    // a receipt of 500 without an invoice, lettered later, then unlettered with its reason
    const b = await invoiceOf(500);
    const onAccount = await change("aicha", (s) => domain.recordPayment(s, { entityId: audit, customerId: customer, date: "2026-06-07", currency: "MRU", amountTxn: 500, bankAccountId: bank }));
    const pay = onAccount.browser[1].id as string;
    expect(domain.unletteredPayments(onAccount.state, audit, customer).map((u) => u.payment.id)).toContain(pay);
    const lettered = await change("aicha", (s) => domain.letterPayment(s, pay, [{ invoiceId: b, amountTxn: 500 }]));
    const alloc = lettered.state.allocations.find((x) => x.paymentId === pay)!;
    expect(lettered.state.salesInvoices.find((i) => i.id === b)!.status).toBe("paid");
    const unlettered = await change("aicha", (s) => domain.unletterAllocation(s, alloc.id, "mauvaise facture"));
    expect(unlettered.state.allocations.some((x) => x.id === alloc.id)).toBe(false);
    expect(unlettered.state.salesInvoices.find((i) => i.id === b)).toMatchObject({ status: "posted", amountPaidTxn: 0 });
    expect(await asSystem(() => tx.query("select reason, status from erp.deletion_request where table_name = 'allocation' and row_id = $1", [alloc.id]))).toEqual([{ reason: "mauvaise facture", status: "approved" }]);
    // a statement line booked, unmatched (its entry reversed), then deleted by a partner, with its reason kept
    const imported = await change("aicha", (s) => domain.importStatement(s, bank, [{ date: "2026-06-08", amount: -800, description: "FRAIS EN DOUBLE" }]));
    const line = imported.state.bankTransactions.find((t) => t.description === "FRAIS EN DOUBLE")!;
    const booked = await change("aicha", (s) => domain.bookByRule(s, line.id, "BANK_FEES"));
    const entryId = booked.state.bankTransactions.find((t) => t.id === line.id)!.journalEntryId!;
    const unmatched = await change("aicha", (s) => domain.unmatchStatementLine(s, line.id, "import en double"));
    expect(unmatched.state.bankTransactions.find((t) => t.id === line.id)!.status).toBe("unmatched");
    expect(unmatched.state.entries.find((e) => e.id === entryId)!.status).toBe("reversed");
    await change("awa", (s) => domain.requestDeletion(s, { table: "bank_transaction", rowId: line.id, label: "FRAIS EN DOUBLE", reason: "import en double", entityId: audit }).state);
    expect(await asSystem(() => tx.query("select 1 from erp.bank_transaction where id = $1", [line.id]))).toHaveLength(0);
    expect(await asSystem(() => tx.query("select reason, status from erp.deletion_request where table_name = 'bank_transaction' and row_id = $1", [line.id]))).toEqual([{ reason: "import en double", status: "approved" }]);
    // the management rules, saved on the entity
    const ruled = await change("adm", (s) => domain.setAccountingOptions(s, audit, { settlementTolerance: 400, preparerMayApprove: true }));
    expect(ruled.state.entities.find((e) => e.id === audit)).toMatchObject({ settlementTolerance: 400, preparerMayApprove: true });
    // an empty fiscal year opened too early, deleted by the administrator, its periods with it
    const opened = await change("adm", (s) => domain.createFiscalYear(s, audit, 2027));
    const fy = opened.state.fiscalYears.find((f) => f.entityId === audit && f.label === "2027")!;
    await change("adm", (s) => domain.requestDeletion(s, { table: "fiscal_year", rowId: fy.id, label: "2027", reason: "créé trop tôt", entityId: audit }).state);
    expect(await asSystem(() => tx.query("select 1 from erp.fiscal_year where id = $1 union all select 1 from erp.period where fiscal_year_id = $1", [fy.id]))).toHaveLength(0);
  });

  it("sales fixes (2026-11-29): a partial credit note beyond what is still owed, a reminder at the lateness's level, a customer deactivated, the invoice link of a draft, a credited invoice, an expired one", async () => {
    const exo = (s: State) => s.taxCodes.find((t) => t.entityId === audit && t.code === "EXO")!.id;
    const made = await change("aicha", (s) => { const [s1, inv] = domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-06-09", currency: "MRU", lines: [{ description: "Mission", quantity: 2, unitPrice: 500, serviceCategory: "AUDIT", taxCodeId: exo(s) }] }); return domain.postInvoice(s1, inv.id); });
    const a = made.browser[1].id as string;
    const paid = await change("aicha", (s) => domain.recordPayment(s, { entityId: audit, customerId: customer, date: "2026-06-10", currency: "MRU", amountTxn: 600, bankAccountId: bank, invoiceId: a }));
    const pay = paid.browser[1].id as string;
    const remainder = (s: State) => domain.paymentRemainder(s, s.customerPayments.find((p) => p.id === pay)!);
    // 700 credited on an invoice of 1 000 that still owed 400: settled, 300 back on the receipt (read back from the database)
    const credited = await change("aicha", (s) => domain.createCreditNote(s, a, "remise", "2026-06-11", undefined, undefined, 700));
    const cn = credited.state.creditNotes.find((c) => c.originalInvoiceId === a)!;
    expect(cn).toMatchObject({ date: "2026-06-11", reason: "remise", totalHt: 700, totalTtc: 700 });
    expect(cn.lines).toMatchObject([{ lineNo: 1, quantity: 1, unitPrice: 700, lineHt: 700 }]);
    expect(credited.state.salesInvoices.find((i) => i.id === a)).toMatchObject({ status: "paid", amountPaidTxn: 1000 });
    expect(credited.state.allocations.filter((x) => x.invoiceId === a).map((x) => x.amountTxn)).toEqual([300]);
    expect(remainder(credited.state)).toBe(300);
    await expect(change("aicha", (s) => domain.createCreditNote(s, a, "encore", "2026-06-11", undefined, undefined, 300.01))).rejects.toThrow();
    // its link says so; settled, it serves the invoice a year after its last event (its due date, 2026-07-09)
    const token = credited.state.salesInvoices.find((i) => i.id === a)!.publicToken!;
    expect(await asSystem(() => readInvoiceLink(tx, token, "2027-07-09"))).toMatchObject({ kind: "invoice", invoice: { data: { status: "paid" }, credit: { full: false, ttc: 700, notes: [{ number: cn.number, date: "2026-06-11", ttc: 700 }] } } });
    expect(await asSystem(() => readInvoiceLink(tx, token, "2027-07-10"))).toEqual({ kind: "expired", until: "2027-07-09" });
    // the rest credited: the invoice cancelled by credit note, the whole receipt back to letter elsewhere
    const rest = await change("aicha", (s) => domain.createCreditNote(s, a, "annulation", "2026-06-12"));
    expect(rest.state.allocations.some((x) => x.invoiceId === a)).toBe(false);
    expect(remainder(rest.state)).toBe(600);
    expect(await asSystem(() => readInvoiceLink(tx, token, "2026-12-01"))).toMatchObject({ kind: "invoice", invoice: { data: { status: "cancelled" }, credit: { full: true, ttc: 1000 } } });
    // still owed, a link never expires; a draft's is not served
    const owed = rest.state.salesInvoices.find((i) => i.number === "IN2605-0003")!;
    expect(await asSystem(() => readInvoiceLink(tx, owed.publicToken!, "2030-01-01"))).toMatchObject({ kind: "invoice" });
    const drafted = await change("aicha", (s) => domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-06-12", currency: "MRU", lines: [{ description: "Brouillon", quantity: 1, unitPrice: 10, serviceCategory: "AUDIT", taxCodeId: exo(s) }] }));
    const draft = drafted.state.salesInvoices.find((i) => i.id === drafted.browser[1].id)!;
    expect(await asSystem(() => readInvoiceLink(tx, draft.publicToken!))).toEqual({ kind: "draft" });
    expect(await asSystem(() => readInvoiceByLink(tx, draft.publicToken!))).toBeNull();
    await change("awa", (s) => domain.requestDeletion(s, { table: "sales_invoice", rowId: draft.id, label: "Brouillon", reason: "essai du lien", entityId: audit }).state);
    // a reminder takes the level the lateness calls for, at once (IN2605-0003 is months late)
    const reminded = await change("aicha", (s) => domain.sendDunning(s, owed.id));
    expect(reminded.state.salesInvoices.find((i) => i.id === owed.id)).toMatchObject({ dunningLevel: 3, lastDunningDate: reminded.state.today });
    // a customer deactivated: kept, not invoiced; reactivated
    const off = await change("aicha", (s) => domain.updateCustomer(s, customer, { active: false }));
    expect(off.state.customers.find((c) => c.id === customer)!.active).toBe(false);
    await expect(change("aicha", (s) => domain.createInvoice(s, { entityId: audit, customerId: customer, date: "2026-06-12", currency: "MRU", lines: [{ description: "x", quantity: 1, unitPrice: 10, serviceCategory: "AUDIT", taxCodeId: exo(s) }] }))).rejects.toThrow(/désactivé/);
    const on = await change("aicha", (s) => domain.updateCustomer(s, customer, { active: true }));
    expect(on.state.customers.find((c) => c.id === customer)!.active).toBe(true);
  });

  it("suppliers: a supplier, an invoice approved by a partner, then paid", async () => {
    const made = await change("aicha", (s) => domain.addSupplier(s, { entityId: audit, name: "Mauritel", regime: "standard" }));
    const supplier = made.state.suppliers[0];
    expect(supplier.code).toBe("F001");
    const invoiced = await change("aicha", (s) => domain.createSupplierInvoice(s, { entityId: audit, supplierId: supplier.id, supplierRef: "MT-2026-06", date: "2026-06-03", currency: "MRU", totalHt: 900000, taxCodeId: null, expenseAccountId: account(s, "620000"), description: "Location bureaux" }));
    let invoice = invoiced.state.supplierInvoices[0];
    if (invoice.status === "pending_approval") {
      invoice = (await change("awa", (s) => domain.approveSupplierInvoice(s, invoice.id))).state.supplierInvoices[0];
    }
    expect(invoice.number).toMatch(/^FA2606-0001$/);
    const paid = await change("aicha", (s) => domain.paySupplierInvoice(s, { invoiceId: invoice.id, date: "2026-06-10", bankAccountId: bank }));
    expect(paid.state.supplierPayments).toMatchObject([{ invoiceId: invoice.id, amount: invoice.netPayable }]);
    expect(paid.state.supplierInvoices[0]).toMatchObject({ status: "paid", amountPaid: invoice.netPayable });
  });

  it("loans: drawn down, the first instalment paid", async () => {
    const made = await change("aicha", (s) => domain.addLoan(s, { entityId: audit, lender: "BNM", reference: "EMP-2026-1", currency: "MRU", principal: 1200000, annualRate: 0.1, months: 12, startDate: "2026-06-01", frequency: "monthly", method: "annuity", bankAccountId: bank, postDrawdown: true }));
    const loan = made.state.loans[0];
    expect(made.state.entries.find((e) => e.id === loan.drawdownEntryId)).toMatchObject({ status: "posted" });
    const paid = await change("aicha", (s) => domain.payInstalment(s, { loanId: loan.id, instalmentNo: 1, date: "2026-07-01" }));
    expect(paid.state.loanPayments).toMatchObject([{ loanId: loan.id, instalmentNo: 1 }]);
    expect(paid.state.loanPayments[0].total).toBeCloseTo(paid.state.loanPayments[0].capital + paid.state.loanPayments[0].interest, 2);
  });

  it("assets: a category, an asset, the year's depreciation (the database keeps the total)", async () => {
    const withCategory = await change("aicha", (s) => {
      const mapped = (key: string) => s.mappings.find((m) => m.entityId === audit && m.key === key && m.qualifier === "IT")!.accountId;
      return domain.addAssetCategory(s, { entityId: audit, code: "IT", name: "Matériel informatique", lifeMonths: 36, method: "linear", assetAccountId: mapped("ASSET"), accDeprAccountId: mapped("ACC_DEPR") });
    });
    const category = withCategory.state.assetCategories[0];
    const bought = await change("aicha", (s) => domain.addAsset(s, { entityId: audit, name: "Portables audit", categoryId: category.id, acquisitionDate: "2026-01-15", cost: 360000, location: "Nouakchott" }));
    const asset = bought.state.assets[0];
    expect(asset).toMatchObject({ category: "Matériel informatique", accumulated: 0, lifeMonths: 36 });
    const fy = bought.state.fiscalYears.find((f) => f.entityId === audit && f.label === "2026")!;
    const run = await change("aicha", (s) => domain.postDepreciation(s, audit, fy.id, "2026-12-31"));
    const total = run.state.depreciationRuns[0].total;
    expect(total).toBeGreaterThan(0);
    expect(run.state.assets[0].accumulated).toBe(total); // added once, by the database
  });

  it("people: an employee, the payroll rules, a payroll posted (a partner: HR is not among an accountant's modules)", async () => {
    const hired = await change("awa", (s) => domain.addEmployee(s, { entityId: audit, firstName: "Mariem", lastName: "Sow", jobTitle: "Auditrice", department: "Audit", category: "senior", hireDate: "2026-01-01", contractType: "CDI", grossSalary: 60000, allowances: 5000 }));
    employee = hired.state.employees[0].id;
    expect(hired.state.employees[0]).toMatchObject({ status: "active", initials: "M.S." });
    const ruled = await change("awa", (s) => domain.setPayrollRules(s, domain.defaultPayrollRules(audit, "MR")));
    expect(ruled.state.payrollRules[0].labels.tax).toBe("ITS");
    const paid = await change("awa", (s) => domain.postPayroll(s, audit, "2026-06", "2026-06-30"));
    const run = paid.state.payrollRuns[0];
    expect(run).toMatchObject({ month: "2026-06", status: "posted" });
    expect(run.lines[0].employeeId).toBe(employee);
    expect(run.totals.employerCost).toBeGreaterThan(run.totals.gross);
  });

  it("the HR room opens to whoever sees the floor (its People tab); its records and changes stay with the HR module", async () => {
    const { state } = await load("aicha");
    expect(domain.canUseModule(state, "hr")).toBe(false);
    expect(domain.canOpenRoom(state, audit, "hr")).toBe(true);
    expect(domain.canOpenRoom(state, it_, "hr")).toBe(false);
    // the people, without their pay
    expect(state.employees).toEqual([expect.objectContaining({ id: employee, initials: "M.S.", grossSalary: 0, allowances: 0 })]);
    expect(state.payrollRuns.length).toBeGreaterThan(0);
    expect(state.payrollRuns.every((r) => r.lines.length === 0 && r.totals.gross > 0)).toBe(true);
    const forged: VanguardChange = {
      calls: [{ name: "addEmployee", input: 0, args: [{ entityId: audit, firstName: "X", lastName: "Y", jobTitle: "", department: "Audit", category: "senior", hireDate: "2026-01-01", contractType: "CDI", grossSalary: 1, allowances: 0 }], ids: [crypto.randomUUID()] }],
      result: 1,
    };
    await expect(send("aicha", forged)).rejects.toThrow(/pas ouvert à votre accès/);
  });

  it("the browser gets the rows of the person's modules, and what their rooms read of the others", async () => {
    const full = await as("sidi", () => loadVanguardState(tx, who("sidi"), accessOf("sidi"), people, { full: true }));
    expect(full.state.salesInvoices.length).toBeGreaterThan(0);
    // a staff member with the accounting module: the ledger, the third parties its pickers name, no sales or payroll
    const { state } = await load("sidi");
    expect(state.entries.length).toBe(full.state.entries.length);
    expect(state.customers.length).toBe(full.state.customers.length);
    expect(state.suppliers.length).toBe(full.state.suppliers.length);
    expect(state.salesInvoices).toEqual([]);
    expect(state.customerPayments).toEqual([]);
    expect(state.bankTransactions).toEqual([]);
    expect(state.supplierInvoices).toEqual([]);
    expect(state.assets).toEqual([]);
    expect(state.payrollRuns.every((r) => r.lines.length === 0)).toBe(true);
    expect(state.auditLog.some((r) => r.table === "sales_invoice" || r.table === "employee")).toBe(false);
    expect(full.state.auditLog.some((r) => r.table === "sales_invoice")).toBe(true);
    // a line takes its entry's or invoice's floor: the history's « Entité courante » keeps it there, not on every floor
    const lines = full.state.auditLog.filter((r) => r.table === "journal_line" || r.table === "sales_invoice_line");
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((r) => !!r.entityId)).toBe(true);
    expect(state.auditLog.some((r) => r.table === "sales_invoice_line")).toBe(false);
    // the accountant has the reports: every module but pay
    const accountant = (await load("aicha")).state;
    expect(accountant.salesInvoices.length).toBe(full.state.salesInvoices.length);
    expect(accountant.employees.every((e) => e.grossSalary === 0)).toBe(true);
    expect(accountant.auditLog.some((r) => r.table === "employee" || r.table === "payroll_run")).toBe(false);
  });

  const version = async () => (await db.query<{ v: number }>("select max(id)::int as v from erp.audit_log")).rows[0].v;
  // a mission as the Missions room saves it (lib/projects/service.ts), on BUMEX Audit
  const mission = (name: string, clientId: string | null, more: { progress?: number; fee?: number } = {}) =>
    asSystem(async () =>
      (await db.query<{ id: string }>(
        `insert into erp.engagement (entity_id, owner_id, client_id, name, project_kind, status, start_date, deadline, fixed_fee, manual_progress)
         values ($1, 'awa', $2, $3, 'client_mission', 'active', '2026-05-01', '2026-07-31', $4, $5) returning id`,
        [audit, clientId, name, more.fee ?? null, more.progress ?? null],
      )).rows[0].id,
    );

  it("missions are erp.engagement: their client's customer, their members, their hours; read-only in the engine", async () => {
    // the customer added in Vanguard got its client (0008: one client, two sides)
    const snim = (await db.query<{ client_id: string }>("select client_id from erp.customer where id = $1", [customer])).rows[0].client_id;
    expect(snim).toBeTruthy();
    engagement = await mission("Audit légal 2025", snim, { progress: 45, fee: 900000 });
    await asSystem(async () => {
      await db.query("insert into erp.engagement_staff (engagement_id, user_id, role) values ($1, 'mariem', 'employee')", [engagement]);
      await db.query("insert into erp.time_entry (engagement_id, user_id, work_date, minutes) values ($1, 'mariem', '2026-05-04', 600), ($1, 'mariem', '2026-05-05', 150)", [engagement]);
      const bp = (await db.query<{ id: string }>("insert into work.client (name, country, tax_id, status) values ('Banque Populaire', 'Mauritanie', '123', 'active') returning id")).rows[0].id;
      return bp;
    }).then((bp) => mission("Conseil fiscal", bp));
    const { state } = await load("aicha");
    const audit2025 = state.engagements.find((e) => e.name === "Audit légal 2025")!;
    expect(audit2025).toMatchObject({ code: "M-001", customerId: customer, status: "active", stage: 3, actualHours: 12.5, staff: ["M.S."], fixedFee: 900000, projectId: engagement });
    // a new client gets its customer where the entity has its chart
    const bp = state.customers.find((c) => c.name === "Banque Populaire")!;
    expect(bp).toMatchObject({ nif: "123", defaultCurrency: "MRU" });
    expect(bp.country).toBeUndefined(); // not a country code
    expect(state.engagements.find((e) => e.name === "Conseil fiscal")).toMatchObject({ code: "M-002", customerId: bp.id });

    await expect(change("aicha", (s) => domain.createTask(s, { entityId: audit, title: "x", module: "missions", assignee: "M.S.", dueDate: "2026-06-15", engagementId: "nope" }))).rejects.toThrow(/Mission inconnue/);
    await expect(change("awa", (s) => domain.requestDeletion(s, { table: "engagement", rowId: engagement, label: "M-001", reason: "test de suppression", entityId: audit }))).rejects.toThrow(/salle Missions/);
  });

  it("a client edited updates its customer accounts (name, e-mail, tax id) and their ledger account", async () => {
    await asSystem(() => db.query("update work.client set name = 'SNIM SA', contact_email = 'finance@snim.mr', tax_id = 'NIF-9' where id = (select client_id from erp.customer where id = $1)", [customer]));
    const { state } = await load("aicha");
    const snim = state.customers.find((c) => c.id === customer)!;
    expect(snim).toMatchObject({ name: "SNIM SA", email: "finance@snim.mr", nif: "NIF-9" });
    expect(state.accounts.find((a) => a.id === snim.arAccountId)?.nameFr).toBe("SNIM SA");
    // the same values again change nothing (the screens' version does not move)
    const before = await version();
    await asSystem(() => db.query("update work.client set name = 'SNIM SA', contact_email = 'finance@snim.mr', tax_id = 'NIF-9' where id = (select client_id from erp.customer where id = $1)", [customer]));
    expect(await version()).toBe(before);
  });

  it("missions in the ERP's work: an assignment, a task, the file archived once completed", async () => {
    const assigned = await change("awa", (s) => domain.assign(s, { entityId: audit, engagementId: engagement, employeeId: employee, start: "2026-06-01", end: "2026-06-30", load: 0.5 }));
    expect(assigned.state.engagements.find((e) => e.id === engagement)!.staff).toEqual(["M.S."]);

    // the tasks are the tickets: the engine's own task changes are not saved
    await expect(change("aicha", (s) => domain.createTask(s, { entityId: audit, title: "Confirmations", module: "missions", assignee: "M.S.", dueDate: "2026-06-15", engagementId: engagement }))).rejects.toThrow(/tickets des missions/);

    // completed in the Missions room, then boxed in the archive rack here
    await asSystem(() => db.query("update erp.engagement set status = 'completed' where id = $1", [engagement]));
    const archived = await change("aicha", (s) => domain.archiveEngagement(s, { engagementId: engagement, kind: "box", boxCount: 2 }));
    expect(archived.state.archives[0]).toMatchObject({ engagementId: engagement, status: "archived", boxCount: 2 });
    expect(archived.state.archives[0].reference).toMatch(/^ARC-\d{4}-0001$/);
    expect(archived.state.engagements.find((e) => e.id === engagement)!.archiveId).toBe(archived.state.archives[0].id);
    // the day it was completed, kept by the database (0028): the billing tab's « Terminé le »
    const today = (await db.query<{ d: string }>("select current_date::text as d")).rows[0].d;
    expect(archived.state.engagements.find((e) => e.id === engagement)!.completedAt).toBe(today);
  });

  it("tasks are the tickets of the missions the person sees, by BUMEX One's rules", async () => {
    const elsewhere = await asSystem(async () =>
      (await db.query<{ id: string }>("insert into erp.engagement (entity_id, owner_id, name, project_kind, deadline) values ($1, 'adm', 'Ailleurs', 'internal_tool', '2026-12-31') returning id", [it_])).rows[0].id,
    );
    await asSystem(async () => {
      const ticket = (id: string, missionId: string, more: string, values: unknown[] = []) =>
        db.query(
          `insert into erp.task (id, engagement_id, title, assignee_id, reporter_id, status, priority, due_date, completed_at, created_at, updated_at)
           values ($1, $2, $3, 'aicha', 'awa', ${more}, '2026-06-01T08:00:00Z', '2026-06-02T08:00:00Z')`,
          [id, missionId, `Ticket ${id}`, ...values],
        );
      await ticket("00000000-0000-4000-8000-0000000000a1", engagement, "'review', 'urgent', '2026-06-10', null");
      await ticket("00000000-0000-4000-8000-0000000000a2", engagement, "'done', 'medium', null, '2026-06-02'");
      await ticket("00000000-0000-4000-8000-0000000000a3", elsewhere, "'todo', 'medium', null, null");
      // a ticket that is neither theirs nor of a mission they manage stays out of their sight
      await db.query("insert into erp.task (engagement_id, title, assignee_id, reporter_id) values ($1, 'Pas pour Aïcha', 'awa', 'awa')", [engagement]);
    });
    const { state } = await load("aicha");
    expect(state.tasks.map((t) => [t.id.slice(-2), t.status, t.priority, t.dueDate, t.assignee, t.engagementId === engagement])).toEqual([
      ["a1", "in_progress", "high", "2026-06-10", "Aïcha Comptable", true],
      ["a2", "done", "normal", "9999-12-31", "Aïcha Comptable", true],
    ]);
    expect(domain.taskStats(state, audit)).toMatchObject({ active: 1, done: 1 });
  });

  it("access is the permissions page's: the engine's account commands are refused", async () => {
    for (const name of ["createUser", "updateUserAccess", "setUserStatus"]) {
      expect(name in vanguardCommands).toBe(false);
      await expect(send("adm", { calls: [{ name, input: 0, args: [], ids: [] }], result: 1 })).rejects.toThrow(/Opération inconnue/);
    }
  });

  it("a person's modules can differ per entity: their rooms, what the server replays, what the browser gets", async () => {
    const { state } = await load("moussa");
    expect(domain.canOpenRoom(state, audit, "accounting")).toBe(true);
    expect(domain.canOpenRoom(state, it_, "accounting")).toBe(false);
    expect(domain.canOpenRoom(state, it_, "archives")).toBe(true);
    expect(domain.canUseModule(state, "accounting")).toBe(true); // on one of his entities
    // the server refuses the module on the entity where it is not his, and lets it through on the other
    const years = Array.from({ length: 13 }, () => crypto.randomUUID());
    await expect(send("moussa", { calls: [{ name: "createFiscalYear", input: 0, args: [it_, 2027], ids: years }], result: 1 })).rejects.toThrow(/sur cette entité/);
    const opened = await change("moussa", (s) => domain.createFiscalYear(s, audit, 2027));
    expect(opened.state.fiscalYears.some((f) => f.entityId === audit && f.label === "2027")).toBe(true);
    // the browser: an entity's rows by its own modules (a bank line by its account's entity), pay by HR
    const full = await as("moussa", () => loadVanguardState(tx, who("moussa"), accessOf("moussa"), people, { full: true }));
    const made = {
      ...full.state,
      entries: [{ id: "e-aud", entityId: audit }, { id: "e-it", entityId: it_ }],
      bankAccounts: [{ id: "b-aud", entityId: audit }, { id: "b-it", entityId: it_ }],
      bankTransactions: [{ id: "t-aud", bankAccountId: "b-aud" }, { id: "t-it", bankAccountId: "b-it" }],
      employees: [{ id: "p-it", entityId: it_, grossSalary: 9, allowances: 1 }],
    } as unknown as State;
    const codes = new Map([[audit, "bumex_audit"], [it_, "bumex_it"]]);
    const seen = visibleState(made, accessOf("moussa"), (id) => codes.get(id));
    expect(seen.entries.map((e) => e.id)).toEqual(["e-aud"]);
    expect(seen.bankAccounts.map((b) => b.id)).toEqual(["b-aud"]);
    expect(seen.bankTransactions.map((t) => t.id)).toEqual(["t-aud"]);
    expect(seen.employees[0].grossSalary).toBe(0);
    const withHr = visibleState(made, { ...accessOf("moussa"), entityModules: { bumex_it: ["hr"] } }, (id) => codes.get(id));
    expect(withHr.employees[0].grossSalary).toBe(9);
    expect(withHr.entries.map((e) => e.id)).toEqual(["e-aud", "e-it"]); // payroll posts to the ledger: HR reads it
    expect(withHr.bankAccounts.map((b) => b.id)).toEqual(["b-aud"]);
  });

  it("the permissions page's choices are stored as the usual modules and the entities that differ", () => {
    const all = ["bumex_holding", "bumex_audit", "bumex_it"] as BumexEntityCode[];
    const std = resolveErpModules("accountant", null);
    const base = { role: "accountant" as ErpRole, allEntities: false, consolidation: false, managesAccess: false };
    expect(storedAccess({ ...base, parts: { bumex_audit: std, bumex_it: [...std].reverse() }, managesAccess: true }, all))
      .toEqual({ role: "accountant", entityCodes: ["bumex_audit", "bumex_it"], modules: null, entityModules: null, managesAccess: false, view3d: false, testFloor: false });
    // the building in 3D retired (2026-11-28): a save never gives it, even asked by an old page
    expect(storedAccess({ ...base, parts: { bumex_audit: std }, view3d: true } as Parameters<typeof storedAccess>[0], all)).toMatchObject({ modules: null, entityModules: null, view3d: false });
    expect(storedAccess({ ...base, parts: { bumex_audit: std, bumex_it: ["archives"] } }, all))
      .toMatchObject({ modules: null, entityModules: { bumex_it: ["archives"] } });
    // what most entities have becomes the usual modules
    expect(storedAccess({ ...base, allEntities: true, parts: { bumex_holding: ["reports"], bumex_audit: ["reports"], bumex_it: std } }, all))
      .toMatchObject({ entityCodes: null, modules: ["reports"], entityModules: { bumex_it: std } });
    // an administrator without the group's consolidation, who manages access
    const every = resolveErpModules("admin", null).filter((m) => m !== "consolidation");
    expect(storedAccess({ role: "admin", allEntities: true, parts: {}, consolidation: false, managesAccess: true }, all))
      .toEqual({ role: "admin", entityCodes: null, modules: every, entityModules: null, managesAccess: true, view3d: false, testFloor: false });
    expect(storedAccess({ role: "admin", allEntities: true, parts: {}, consolidation: true, managesAccess: false }, all)).toMatchObject({ modules: null });
    expect(storedAccess({ ...base, parts: {} }, all)).toBe("no_entity");
    expect(storedAccess({ ...base, parts: { bumex_audit: ["missions" as ErpModuleKey] } }, all)).toBe("invalid");
    expect(storedAccess({ ...base, parts: { bumex_audit: ["consolidation"] } }, all)).toBe("invalid");
    expect(storedAccess({ ...base, parts: { bumex_sa: std } }, all)).toBe("invalid");
    expect(storedAccess({ ...base, role: "boss" as ErpRole, parts: { bumex_audit: std } }, all)).toBe("invalid");
    // the test floor (0011): its own flag, never among the entities, its parts an exception when not the usual ones
    expect(storedAccess({ ...base, allEntities: true, parts: { bumex_testing: std } }, all, "bumex_testing"))
      .toMatchObject({ entityCodes: null, modules: null, entityModules: null, testFloor: true });
    expect(storedAccess({ ...base, parts: { bumex_audit: std, bumex_testing: ["accounting"] } }, all, "bumex_testing"))
      .toMatchObject({ entityCodes: ["bumex_audit"], modules: null, entityModules: { bumex_testing: ["accounting"] }, testFloor: true });
    expect(storedAccess({ ...base, parts: { bumex_testing: std } }, all, "bumex_testing")).toMatchObject({ entityCodes: [], testFloor: true });
    expect(storedAccess({ ...base, parts: { bumex_testing: std } }, all)).toBe("invalid");
  });

  it("the test floor (0011): only whoever has it gets it; its sample books go through the writers; the group's figures leave it out", async () => {
    expect((await load("adm")).state.entities.some((e) => e.isTest)).toBe(false);
    const tester = { ...accessOf("adm"), testFloor: true };
    await asSystem(() => tx.query("update erp.user_access set test_floor = true where user_id = 'adm'"));
    try {
      const { state: before } = await as("adm", () => loadVanguardState(tx, who("adm"), tester, people, { checkChains: false, full: true }));
      const floor = before.entities.find((e) => e.isTest)!;
      expect(floor.code).toBe("TEST");
      const after = withIdSource(() => crypto.randomUUID(), () => testFloorBooks(before, floor.id));
      await asSystem(() => saveVanguardChange(tx, before, after));
      // its books only in test mode (0013), and then only its books
      const real = (await as("adm", () => loadVanguardState(tx, who("adm"), tester, people))).state;
      expect(real.session.testMode).toBe(false);
      expect(real.accounts.some((a) => a.entityId === floor.id)).toBe(false);
      const { state } = await as("adm", () => loadVanguardState(tx, who("adm"), tester, people), true);
      expect(state.session.testMode).toBe(true);
      expect(state.accounts.some((a) => a.entityId === floor.id)).toBe(true);
      expect(state.accounts.every((a) => a.entityId === floor.id)).toBe(true);
      expect(state.salesInvoices.filter((i) => i.entityId === floor.id).map((i) => i.status).sort()).toEqual(["draft", "posted", "posted"]);
      // its clients are the floor's own
      expect((await db.query<{ n: number }>("select count(*)::int as n from work.client where is_test")).rows[0].n).toBe(3);
      // the group's figures: the same with or without the test floor's revenue
      const without = { ...state, entities: state.entities.filter((e) => !e.isTest) };
      expect(groupFigures(state).sumRevenue).toBe(groupFigures(without).sumRevenue);
      expect(groupFigures(state).floors.some((f) => f.entity.isTest)).toBe(false);
    } finally {
      await asSystem(() => tx.query("update erp.user_access set test_floor = false where user_id = 'adm'"));
    }
  });

  it("a screen asks what changed since its marks: nothing, the tickets alone, or the whole state (store.ts sync)", async () => {
    const sync = (uid: string, since: VanguardMarks) => as(uid, () => syncVanguardState(tx, who(uid), accessOf(uid), people, since));
    const byId = <T extends { id: string }>(list: T[]) => [...list].sort((a, b) => a.id.localeCompare(b.id));
    const readers = ["aicha", "awa", "sidi"];
    // what the tickets alone give, put in each person's state, is what reading it whole gives (store.ts hydrateWork)
    const sameAsWhole = async (before: Record<string, State>, since: VanguardMarks, changed: string[]) => {
      for (const uid of readers) {
        const part = await sync(uid, since);
        expect(part).toMatchObject({ kind: "work", changed });
        if (part.kind !== "work") throw new Error(`expected the tickets alone for ${uid}`);
        expect("entries" in part).toBe(false);
        const merged = mergeWork(before[uid], part);
        const whole = (await load(uid)).state;
        expect(byId(merged.tasks)).toEqual(byId(whole.tasks));
        expect(merged.engagements).toEqual(whole.engagements);
        expect(merged.auditLog).toEqual(whole.auditLog);
      }
    };
    // one after the other: one connection, one session at a time
    const states = async () => {
      const out: Record<string, State> = {};
      for (const uid of readers) out[uid] = (await load(uid)).state;
      return out;
    };

    let { marks } = await load("aicha");
    expect(await sync("aicha", marks)).toMatchObject({ kind: "same", changed: [] });
    // a new ticket (its number taken from its floor: not a change of the state)
    let before = await states();
    const ticket = await asSystem(async () => (await db.query<{ id: string }>("insert into erp.task (engagement_id, title, reporter_id, priority) values ($1, 'Lettre de mission', 'awa', 'medium') returning id", [engagement])).rows[0].id);
    await sameAsWhole(before, marks, ["task"]);
    expect((await load("awa")).state.tasks.some((t) => t.title === "Lettre de mission")).toBe(true);
    // time logged on it: its hours
    marks = (await load("aicha")).marks;
    before = await states();
    await asSystem(() => db.query("insert into erp.time_entry (engagement_id, user_id, work_date, minutes, task_id) values ($1, 'mariem', '2026-05-06', 90, $2)", [engagement, ticket]));
    await sameAsWhole(before, marks, ["time_entry"]);
    // archived: gone from the tickets
    marks = (await load("aicha")).marks;
    before = await states();
    await asSystem(() => db.query("update erp.task set status = 'archived' where id = $1", [ticket]));
    await sameAsWhole(before, marks, ["task"]);
    // the same marks again: nothing
    marks = (await load("aicha")).marks;
    expect(await sync("aicha", marks)).toMatchObject({ kind: "same" });
    // anything else (a mission's progress set by hand): the whole state
    await asSystem(() => db.query("update erp.engagement set manual_progress = 50 where id = $1", [engagement]));
    const full = await sync("aicha", marks);
    expect(full).toMatchObject({ kind: "full" });
    expect(full.changed).toContain("engagement");
    if (full.kind !== "full") throw new Error("expected the whole state");
    expect(full.state.engagements.length).toBeGreaterThan(0);
    // a person (not audited: work.change_seq) reads the whole state too
    await asSystem(() => db.query("update work.person set full_name = full_name where id = 'mariem'"));
    expect(await sync("aicha", full.marks)).toMatchObject({ kind: "full", changed: ["person"] });
  });

  it("a partner deletes a customer without documents; its auxiliary account stays in the ledger history", async () => {
    const made = await change("aicha", (s) => domain.addCustomer(s, { entityId: audit, name: "Prospect", regime: "standard", country: "MR", defaultCurrency: "MRU", paymentTermsDays: 30 }));
    const prospect = made.state.customers.find((c) => c.name === "Prospect")!;
    const gone = await change("awa", (s) => domain.requestDeletion(s, { table: "customer", rowId: prospect.id, label: prospect.name, reason: "doublon", entityId: audit }));
    expect(gone.state.customers.some((c) => c.id === prospect.id)).toBe(false);
  });
});

describe("sign-in limits (0022, lib/auth/throttle.ts)", () => {
  it("refuses an address after 5 failures in 15 minutes, a caller after 20; a success clears the address; resets: 3 an hour", async () => {
    const ip = "198.51.100.7";
    expect(await asSystem(() => throttle.signInCheck(tx, "guess@bumex.mr", ip))).toEqual({ ok: true });
    for (let i = 0; i < 5; i++) await asSystem(() => throttle.signInFailed(tx, "Guess@bumex.mr", ip));
    const locked = await asSystem(() => throttle.signInCheck(tx, "guess@bumex.mr", ip));
    expect(locked).toMatchObject({ ok: false });
    expect(locked.ok === false && locked.retryMinutes).toBeGreaterThanOrEqual(14);
    // another address from the same caller is still let in, until the caller's own limit
    expect(await asSystem(() => throttle.signInCheck(tx, "other@bumex.mr", ip))).toEqual({ ok: true });
    for (let i = 0; i < 15; i++) await asSystem(() => throttle.signInFailed(tx, `x${i}@bumex.mr`, ip));
    expect(await asSystem(() => throttle.signInCheck(tx, "other@bumex.mr", ip))).toMatchObject({ ok: false });
    expect(await asSystem(() => throttle.signInCheck(tx, "other@bumex.mr", "203.0.113.9"))).toEqual({ ok: true });
    // a success clears the address's failures (the caller's stay)
    await asSystem(() => throttle.signInSucceeded(tx, "guess@bumex.mr"));
    expect(await asSystem(() => throttle.signInCheck(tx, "guess@bumex.mr", "203.0.113.9"))).toEqual({ ok: true });
    // reset links: 3 an hour for an address
    const sent = [];
    for (let i = 0; i < 4; i++) sent.push(await asSystem(() => throttle.resetRequested(tx, "reset@bumex.mr", "203.0.113.10")));
    expect(sent).toEqual([true, true, true, false]);
    // the addresses are not kept in clear, and no person's session reads the table
    const keys = await asSystem(() => tx.query<{ key: string }>("select key from work.auth_attempt"));
    expect(keys.some((k) => k.key.includes("@"))).toBe(false);
    await expect(as("aicha", () => tx.query("select count(*)::int as n from work.auth_attempt"))).resolves.toEqual([{ n: 0 }]);
  });
});

