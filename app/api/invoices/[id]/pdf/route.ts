import { Buffer } from "node:buffer";

import { NextResponse } from "next/server";

import { logActivity } from "@/lib/activity/service";
import { getAuthContext, getDevPreviewAuthContext, isDevPreviewAuthEnabled } from "@/lib/auth/server";
import { generateInvoicePdf } from "@/lib/finance/invoice-pdf";
import { getInvoicePdfFileName } from "@/lib/finance/invoice-view";
import { getInvoiceById } from "@/lib/finance/service";
import { getCurrentLocale } from "@/lib/i18n/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  const previewAuth = isDevPreviewAuthEnabled() ? getDevPreviewAuthContext() : null;
  const effectiveAuth = auth.user && auth.profile && auth.role ? auth : previewAuth;
  const effectiveRole = effectiveAuth?.role ?? null;
  // the refusals in the person's language (2026-11-30: "Unauthorized" and "Not found" were English only)
  const locale = await getCurrentLocale();

  if (!effectiveRole) {
    return new NextResponse(
      locale === "fr" ? "Connectez-vous pour ouvrir cette facture." : "Sign in to open this invoice.",
      { status: 401 },
    );
  }

  const { id } = await params;
  const invoice = await getInvoiceById(id, effectiveRole);

  if (!invoice) {
    return new NextResponse(
      locale === "fr" ? "Cette facture est introuvable ou ne vous est pas ouverte." : "This invoice could not be found or is not open to you.",
      { status: 404 },
    );
  }

  if (invoice.approval_status !== "approved") {
    return new NextResponse(
      locale === "fr" ? "Cette facture attend la validation d’un administrateur." : "This invoice is awaiting administrator approval.",
      { status: 403 },
    );
  }

  const pdfBytes = await generateInvoicePdf(invoice, locale);
  const url = new URL(request.url);
  const download = url.searchParams.get("download") === "1";

  if (effectiveAuth?.profile) {
    await logActivity({
      userId: effectiveAuth.profile.id,
      action: download ? "Downloaded invoice PDF" : "Viewed invoice PDF",
      entityType: "invoice",
      entityId: invoice.id,
      metadata: {
        kind: "view",
        summary: download ? "Invoice PDF downloaded" : "Invoice PDF opened",
      },
    });
  }

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${getInvoicePdfFileName(invoice)}"`,
    },
  });
}
