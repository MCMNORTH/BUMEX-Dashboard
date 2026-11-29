import "server-only";

import { isErpDatabaseConfigured, withErpSystemSession, type ErpTransaction } from "@/lib/erp/db";
import type { InvoiceSheetData } from "@/vanguard/one/InvoiceSheet";

// An invoice read by its link (its QR code, /i/<token>, migration 0018), for anyone who has the link: the invoice, its
// lines, its entity's letterhead, its customer and the bank printed on it, nothing else. The token is a random uuid
// per invoice; the server reads for nobody in particular ("invoice-link"), every entity visible, like an invitation.
// What the link serves (2026-11-29; it served any invoice, drafts included, forever):
// - a draft: nothing of it ("not issued yet"): a draft is not an invoice sent to anyone;
// - an issued invoice (validated, posted, paid) while it is still owed, then for a year after its last event (its due
//   date, its last reminder, receipt or credit note): after that, "this link has expired";
// - its credit notes, so the page says when it was cancelled or reduced by one.
// The token stays the uuid the QR codes already printed carry (a signed token would need a secret the browser that
// draws the QR code does not have, and would break every invoice already sent); the expiry is checked here, server side.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const LINK_VALIDITY_DAYS = 365;

export type LinkedCredit = { notes: { number: string; date: string; ttc: number }[]; ttc: number; full: boolean };
export type LinkedInvoice = { data: Omit<InvoiceSheetData, "url">; customerCountry: string | null; credit?: LinkedCredit };
export type InvoiceLink = { kind: "invoice"; invoice: LinkedInvoice } | { kind: "draft" } | { kind: "expired"; until: string };

const isoToday = () => new Date().toISOString().slice(0, 10);
const plusDays = (iso: string, days: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

type InvoiceRow = {
  id: string; entity_id: string; number: string | null; status: string; date: string; due_date: string; currency: string; payment_mode: string;
  total_ht: number; total_tax: number; total_ttc: number; withholding_rate: number; withholding_amount: number; net_payable: number;
  bank_account_id: string | null; withholding_code_id: string | null;
  e_name: string; e_country: string; e_address: string | null; e_phone: string | null; e_fax: string | null; e_email: string | null; e_web: string | null;
  e_nif: string | null; e_capital: number | null; e_capital_currency: string | null; e_logo: string | null;
  c_name: string; c_address: string | null; c_nif: string | null; c_country: string | null;
  paid: number; last_event: string;
};
type LineRow = { line_no: number; description: string; quantity: number; unit_price: number; tax_rate: number | null; line_ht: number; wht_rate: number | null };
type BankRow = { bank_name: string | null; account_holder: string | null; iban: string | null; bic: string | null; account_number: string | null; rib: string | null };

const opt = <T,>(v: T | null | undefined) => (v === null || v === undefined || v === "" ? undefined : v);

export async function findInvoiceLink(token: string): Promise<InvoiceLink | null> {
  if (typeof token !== "string" || !UUID.test(token) || !isErpDatabaseConfigured()) return null;
  return withErpSystemSession("invoice-link", (tx) => readInvoiceLink(tx, token));
}

// the invoice itself, when its link serves it (none: unknown, a draft, expired)
export async function readInvoiceByLink(tx: ErpTransaction, token: string, today?: string): Promise<LinkedInvoice | null> {
  const link = await readInvoiceLink(tx, token, today);
  return link?.kind === "invoice" ? link.invoice : null;
}

// in a system session (erp.open_system_session)
export async function readInvoiceLink(tx: ErpTransaction, token: string, today = isoToday()): Promise<InvoiceLink | null> {
  if (typeof token !== "string" || !UUID.test(token)) return null;
  const [inv] = await tx.query<InvoiceRow>(
    `select i.id, i.entity_id, i.number, i.status::text as status, i.invoice_date::text as date, i.due_date::text as due_date, i.currency::text as currency,
            coalesce(nullif(trim(i.payment_mode), ''), 'Virement') as payment_mode,
            i.total_ht::float8 as total_ht, i.total_tax::float8 as total_tax, i.total_ttc::float8 as total_ttc,
            coalesce(i.withholding_rate, 0)::float8 as withholding_rate, coalesce(i.withholding_amount, 0)::float8 as withholding_amount,
            coalesce(i.net_payable, i.total_ttc)::float8 as net_payable, i.bank_account_id, i.withholding_code_id,
            e.name as e_name, e.country::text as e_country, e.address_lines as e_address, e.phone as e_phone, e.fax as e_fax, e.email as e_email,
            e.web as e_web, e.nif as e_nif, e.capital_amount::float8 as e_capital, e.capital_currency::text as e_capital_currency, e.logo_url as e_logo,
            c.name as c_name, c.nif as c_nif, c.country::text as c_country, coalesce(i.amount_paid_txn, 0)::float8 as paid,
            greatest(i.due_date, i.last_dunning_date,
                     (select max(p.payment_date) from erp.allocation a join erp.customer_payment p on p.id = a.payment_id
                       where a.side = 'ar' and a.document_id = i.id),
                     (select max(n.note_date) from erp.credit_note n where n.original_invoice_id = i.id and n.status <> 'cancelled'))::text as last_event,
            coalesce(nullif(trim(c.address_lines), ''),
                     (select nullif(concat_ws(E'\\n', nullif(trim(w.address), ''), nullif(trim(w.city), '')), '') from work.client w where w.id = c.client_id)) as c_address
       from erp.sales_invoice i
       join erp.entity e on e.id = i.entity_id
       join erp.customer c on c.id = i.customer_id
      where i.public_token = $1::uuid`,
    [token],
  );
  if (!inv) return null;
  if (inv.status === "draft") return { kind: "draft" };
  const owed = inv.status !== "cancelled" && inv.net_payable - inv.paid > 0.004;
  const until = plusDays(inv.last_event, LINK_VALIDITY_DAYS);
  if (!owed && today > until) return { kind: "expired", until };
  const credits = await tx.query<{ number: string | null; date: string; ttc: number }>(
    `select number, note_date::text as date, total_ttc::float8 as ttc from erp.credit_note
      where original_invoice_id = $1 and status <> 'cancelled' order by note_date, created_at`,
    [inv.id],
  );
  const creditTtc = Math.round(credits.reduce((a, c) => a + c.ttc, 0) * 100) / 100;
  const lines = await tx.query<LineRow>(
    `select line_no, description, quantity::float8 as quantity, unit_price::float8 as unit_price, tax_rate_snapshot::float8 as tax_rate, line_ht::float8 as line_ht,
            withholding_rate::float8 as wht_rate
       from erp.sales_invoice_line where invoice_id = $1 order by line_no`,
    [inv.id],
  );
  // its notes (invoiceNotes in vanguard/ui/panels/Clients.tsx): the WHT's when a line bears it, then each VAT code's of
  // the lines, in their order
  const notes = await tx.query<{ fr: string | null; en: string | null }>(
    `select t.legal_mention_fr as fr, t.legal_mention_en as en
       from (select $2::uuid as id, -1 as first where $3::boolean
             union all
             select tax_code_id, min(line_no) from erp.sales_invoice_line where invoice_id = $1 and tax_code_id is not null group by tax_code_id) c
       join erp.tax_code t on t.id = c.id
      where coalesce(t.legal_mention_fr, t.legal_mention_en) is not null
      order by c.first`,
    [inv.id, inv.withholding_code_id, inv.withholding_amount > 0 && !!inv.withholding_code_id],
  );
  // the invoice's bank, else the one Vanguard prints by default (invoiceBankFor in lib/erp/engine/bank.ts)
  const [bank] = await tx.query<BankRow>(
    `select bank_name, account_holder, iban, bic, account_number, rib from erp.bank_account
      where ${inv.bank_account_id ? "id = $1" : "entity_id = $1 and active and not is_cash"}
      order by (favorite and currency = $2) desc, favorite desc, (show_on_invoices and currency = $2) desc, (currency = $2) desc, name
      limit 1`,
    [inv.bank_account_id ?? inv.entity_id, inv.currency],
  );
  const data: LinkedInvoice["data"] = {
    number: opt(inv.number),
    status: credits.length && creditTtc >= inv.total_ttc - 0.004 ? "cancelled" : inv.status, // credited in full: printed cancelled
    date: inv.date,
    dueDate: inv.due_date,
    currency: inv.currency,
    paymentMode: inv.payment_mode,
    lines: lines.map((l) => ({ lineNo: l.line_no, description: l.description, quantity: l.quantity, unitPrice: l.unit_price, taxRateSnapshot: l.tax_rate ?? 0, lineHt: l.line_ht, withholdingRate: l.wht_rate ?? undefined })),
    totalHt: inv.total_ht,
    totalTax: inv.total_tax,
    totalTtc: inv.total_ttc,
    withholdingRate: inv.withholding_rate,
    withholdingAmount: inv.withholding_amount,
    netPayable: inv.net_payable,
    notes: notes.map((n) => ({ fr: opt(n.fr), en: opt(n.en) })),
    entity: {
      name: inv.e_name, country: inv.e_country, address: opt(inv.e_address), phone: opt(inv.e_phone), fax: opt(inv.e_fax), email: opt(inv.e_email),
      web: opt(inv.e_web), nif: opt(inv.e_nif), capitalAmount: opt(inv.e_capital), capitalCurrency: opt(inv.e_capital_currency), logoUrl: opt(inv.e_logo),
    },
    customer: { name: inv.c_name, address: opt(inv.c_address), nif: opt(inv.c_nif) },
    bank: bank && bank.bank_name
      ? { bankName: bank.bank_name, accountHolder: opt(bank.account_holder), iban: opt(bank.iban), bic: opt(bank.bic), accountNumber: opt(bank.account_number), rib: opt(bank.rib) }
      : undefined,
  };
  const credit: LinkedCredit | undefined = credits.length
    ? { notes: credits.map((c) => ({ number: c.number ?? "", date: c.date, ttc: c.ttc })), ttc: creditTtc, full: creditTtc >= inv.total_ttc - 0.004 }
    : undefined;
  return { kind: "invoice", invoice: { data, customerCountry: inv.c_country, credit } };
}
