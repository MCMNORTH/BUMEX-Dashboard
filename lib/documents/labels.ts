import type { Locale } from "@/lib/i18n/config";
import type {
  DocumentClientPreview,
  DocumentContractPreview,
  DocumentInvoicePreview,
  DocumentPaymentPreview,
  DocumentProjectPreview,
  DocumentRecord,
  DocumentTicketPreview,
  DocumentTransferPreview,
} from "@/types/document";

// What a document is linked to (the Documents tab's « Lié à » / "Linked to", a client's page), in the person's language
// (audit 2026-11-29, defect 36: the fallbacks were English only). The linked record's own name when the person may read
// it; otherwise what it is (« Client lié » / "Linked client"): a record they may not see, or one deleted since.
export type DocumentLinks = {
  client: DocumentClientPreview | null;
  project: DocumentProjectPreview | null;
  contract: DocumentContractPreview | null;
  ticket: DocumentTicketPreview | null;
  invoice: DocumentInvoicePreview | null;
  payment: DocumentPaymentPreview | null;
  transfer: DocumentTransferPreview | null;
};

export function documentRelatedLabel(relatedType: DocumentRecord["related_type"], links: DocumentLinks, locale: Locale): string {
  const say = (fr: string, en: string) => (locale === "fr" ? fr : en);
  const { client, project, contract, ticket, invoice, payment, transfer } = links;
  switch (relatedType) {
    case "archive":
      return say("Archives générales de l’entreprise", "General company archive");
    case "client":
      return client?.name ?? say("Client lié", "Linked client");
    case "project":
      return project?.name ?? say("Mission liée", "Linked mission");
    case "contract":
      return contract?.title ?? say("Contrat lié", "Linked contract");
    case "invoice":
      return invoice?.invoice_number ?? say("Facture liée", "Linked invoice");
    case "task":
      return ticket?.title ?? say("Ticket lié", "Linked ticket");
    case "payment":
      return payment?.reference?.trim() || (payment ? say(`Paiement ${payment.currency} ${payment.amount}`, `Payment ${payment.currency} ${payment.amount}`) : say("Paiement lié", "Linked payment"));
    case "transfer":
      return transfer?.transfer_reference ?? say("Virement lié", "Linked transfer");
    default:
      return say("Archives générales", "General archive");
  }
}
