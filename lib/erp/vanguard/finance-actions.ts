"use server";

import { canRoleAccessRoute } from "@/lib/auth/permissions";
import { requireErpAccess } from "@/lib/erp/server";
import { getBankStatements, getInvoices, getPayments, getTransfers } from "@/lib/finance/service";

// The Reports room's "Archives financières" part (vanguard/one/FinanceArchive.tsx): BUMEX One's finance records,
// read-only since the ERP keeps the books (choice of 2026-10-24; the database refuses every change: work.finance_*,
// 0008), for the people its Finance pages were for.

export type FinanceArchive = {
  invoices: { id: string; number: string; client: string | null; project: string | null; issued: string; due: string; ht: number; tax: number; ttc: number; currency: string; status: string; approved: boolean }[];
  payments: { id: string; client: string | null; invoice: string | null; amount: number; currency: string; date: string | null; due: string | null; method: string; status: string; reference: string | null }[];
  transfers: { id: string; reference: string; beneficiary: string; bank: string | null; amount: number; currency: string; date: string | null; status: string; category: string; entity: string }[];
  statements: { id: string; label: string; account: string | null; date: string | null; currency: string | null; lines: number }[];
  /** the parts that could not be read (shown with « Réessayer »); all four failing is an error */
  unread: ("invoices" | "payments" | "transfers" | "statements")[];
} | null;

export async function financeArchiveAction(): Promise<FinanceArchive> {
  const { auth } = await requireErpAccess();
  if (!canRoleAccessRoute(auth.role, "finance")) return null;
  const role = auth.role;
  // a part that fails is said, not shown as empty (2026-11-30); a dated transfer or statement may have no date (0008)
  const unread: NonNullable<FinanceArchive>["unread"] = [];
  const part = <T,>(name: NonNullable<FinanceArchive>["unread"][number], read: Promise<T[]>) =>
    read.catch((error: unknown) => {
      console.error(`finance archive: ${name} unread`, error);
      unread.push(name);
      return [] as T[];
    });
  const [invoices, payments, transfers, statements] = await Promise.all([
    part("invoices", getInvoices(role)),
    part("payments", getPayments(role)),
    part("transfers", getTransfers(role)),
    part("statements", getBankStatements(role)),
  ]);
  if (unread.length === 4) throw new Error("finance archive unread");
  return {
    unread,
    invoices: invoices.map((i) => ({ id: i.id, number: i.invoice_number, client: i.client?.name ?? null, project: i.project?.name ?? null, issued: i.issue_date, due: i.due_date, ht: i.amount_ht, tax: i.tax_amount, ttc: i.amount_ttc, currency: i.currency, status: i.status, approved: i.approval_status === "approved" })),
    payments: payments.map((p) => ({ id: p.id, client: p.client?.name ?? null, invoice: p.invoice?.invoice_number ?? null, amount: p.amount, currency: p.currency, date: p.payment_date, due: p.due_date, method: p.method, status: p.status, reference: p.reference })),
    transfers: transfers.map((t) => ({ id: t.id, reference: t.transfer_reference, beneficiary: t.beneficiary_name, bank: t.beneficiary_bank, amount: t.amount, currency: t.currency, date: t.transfer_date, status: t.status, category: t.category, entity: t.entity })),
    statements: statements.map((s) => ({ id: s.id, label: s.statement_label, account: s.account_label, date: s.statement_date, currency: s.currency, lines: s.lines.length })),
  };
}
