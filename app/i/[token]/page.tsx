import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { findInvoiceLink, type LinkedCredit } from "@/lib/erp/invoice-link";
import { InvoiceFit } from "@/vanguard/one/InvoiceFit";
import { defaultInvoiceLang, InvoiceSheet, type InvoiceLang } from "@/vanguard/one/InvoiceSheet";

import { InvoiceToolbar } from "./toolbar";

// An invoice's public page, where its QR code leads (asked on 2026-11-17): the invoice as printed, for whoever has the
// link, without signing in (lib/erp/invoice-link.ts); English or French, printed or saved as PDF from the browser.
// The token stays out of any other site's logs (no referrer), and out of search engines.
// 2026-11-29: a draft is not served ("not issued yet"); a link past its validity says it expired; a credit note on the
// invoice is said above it (cancelled in full: the invoice prints "cancelled").
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "BUMEX · Invoice", referrer: "no-referrer", robots: { index: false, follow: false } };

const dmy = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; };
const money = (x: number, lang: InvoiceLang) => {
  const [i, f] = x.toFixed(2).split(".");
  return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "fr" ? " " : ",")}${lang === "fr" ? "," : "."}${f}`;
};

function Unavailable({ reason }: { reason: "draft" | "expired" }) {
  const text = reason === "draft"
    ? {
        fr: ["Facture non disponible", "Cette facture n'est pas encore émise : elle ne peut pas être consultée par ce lien. Demandez-la à son émetteur."],
        en: ["Invoice not available", "This invoice has not been issued yet: it cannot be viewed through this link. Ask its issuer for it."],
      }
    : {
        fr: ["Lien expiré", "Ce lien de facture n'est plus valable. Demandez un nouvel envoi de la facture à son émetteur."],
        en: ["Link expired", "This invoice link is no longer valid. Ask the issuer to send the invoice again."],
      };
  return (
    <main style={{ minHeight: "100dvh", background: "#e9edf2", padding: "48px 16px", fontFamily: "Helvetica, Arial, sans-serif", color: "#2c3138" }}>
      <div style={{ maxWidth: 520, margin: "0 auto", background: "#fff", border: "1px solid #d7dde5", borderRadius: 2, padding: "24px 24px 20px", boxShadow: "0 2px 18px rgba(15, 35, 60, .10)" }}>
        <div lang="fr">
          <h1 style={{ fontSize: 20, margin: "0 0 8px", color: "#1c3552" }}>{text.fr[0]}</h1>
          <p style={{ margin: 0, lineHeight: 1.5 }}>{text.fr[1]}</p>
        </div>
        <hr style={{ border: 0, borderTop: "1px solid #e6eaef", margin: "18px 0" }} />
        <div lang="en">
          <h2 style={{ fontSize: 17, margin: "0 0 8px", color: "#1c3552" }}>{text.en[0]}</h2>
          <p style={{ margin: 0, lineHeight: 1.5 }}>{text.en[1]}</p>
        </div>
      </div>
    </main>
  );
}

function CreditBanner({ credit, currency, lang }: { credit: LinkedCredit; currency: string; lang: InvoiceLang }) {
  const fr = lang === "fr";
  const list = credit.notes.map((n) => `${n.number} ${fr ? "du" : "of"} ${dmy(n.date)} (${money(n.ttc, lang)} ${currency})`).join(" · ");
  const text = credit.full
    ? (fr ? `Facture annulée par avoir : ${list}. Elle n'est plus due.` : `Invoice cancelled by credit note: ${list}. It is no longer due.`)
    : (fr ? `Avoir émis sur cette facture : ${list}. Le montant dû en est réduit d'autant.` : `Credit note issued on this invoice: ${list}. The amount due is reduced accordingly.`);
  return (
    <div className="ivx-noprint" role="status" style={{ maxWidth: 820, margin: "0 auto 12px", padding: "10px 14px", borderRadius: 2, fontFamily: "Helvetica, Arial, sans-serif", fontSize: 14,
      background: credit.full ? "#fdecea" : "#fff4e5", border: `1px solid ${credit.full ? "#f1b0a9" : "#f3cf96"}`, color: "#2c3138" }}>
      {text}
    </div>
  );
}

export default async function InvoiceLinkPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ lang?: string; print?: string }> }) {
  const { token } = await params;
  const query = await searchParams;
  const link = await findInvoiceLink(token).catch((error) => {
    console.error("[invoice-link]", error instanceof Error ? error.message : "unknown");
    return null;
  });
  if (!link) notFound();
  if (link.kind !== "invoice") return <Unavailable reason={link.kind} />;
  const found = link.invoice;

  const lang: InvoiceLang = query.lang === "fr" || query.lang === "en" ? query.lang : defaultInvoiceLang(found.data.currency, found.customerCountry ?? undefined);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const url = host ? `${proto}://${host}/i/${token}` : undefined;

  return (
    <main style={{ minHeight: "100dvh", background: "#e9edf2", padding: "16px 12px 32px" }} className="ivx-screen">
      <style>{"@media print { @page { size: A4; margin: 0; } html, body, .ivx-screen { background: #fff !important; padding: 0 !important; } .ivx-noprint { display: none !important; } .ivx-screen .ivx-page { box-shadow: none !important; } }"}</style>
      <InvoiceToolbar lang={lang} number={found.data.number} autoPrint={query.print === "1"} />
      {found.credit && <CreditBanner credit={found.credit} currency={found.data.currency} lang={lang} />}
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <InvoiceFit>
          <div style={{ boxShadow: "0 2px 18px rgba(15, 35, 60, .14)" }}>
            <InvoiceSheet data={{ ...found.data, url }} lang={lang} />
          </div>
        </InvoiceFit>
      </div>
    </main>
  );
}
