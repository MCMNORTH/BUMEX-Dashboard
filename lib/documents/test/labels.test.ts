import { describe, expect, it } from "vitest";

import { documentRelatedLabel, type DocumentLinks } from "../labels";

// What a document is linked to, in the person's language (audit 2026-11-29, defect 36).
const none: DocumentLinks = { client: null, project: null, contract: null, ticket: null, invoice: null, payment: null, transfer: null };

describe("what a document is linked to", () => {
  it("is the linked record's own name when the person may read it", () => {
    const links: DocumentLinks = {
      ...none,
      client: { id: "c", name: "Banque du Sahel", status: "active", contact_email: null },
      payment: { id: "p", reference: "  ", status: "received", amount: 1200, currency: "MRU" } as DocumentLinks["payment"],
    };
    expect(documentRelatedLabel("client", links, "fr")).toBe("Banque du Sahel");
    expect(documentRelatedLabel("client", links, "en")).toBe("Banque du Sahel");
    expect(documentRelatedLabel("payment", links, "fr")).toBe("Paiement MRU 1200");
    expect(documentRelatedLabel("payment", links, "en")).toBe("Payment MRU 1200");
  });

  it("says what it is, in French or in English, when the record is not readable", () => {
    const fr = (["archive", "client", "project", "contract", "invoice", "task", "payment", "transfer"] as const).map((type) => documentRelatedLabel(type, none, "fr"));
    expect(fr).toEqual(["Archives générales de l’entreprise", "Client lié", "Mission liée", "Contrat lié", "Facture liée", "Ticket lié", "Paiement lié", "Virement lié"]);
    const en = (["archive", "client", "project", "contract", "invoice", "task", "payment", "transfer"] as const).map((type) => documentRelatedLabel(type, none, "en"));
    expect(en).toEqual(["General company archive", "Linked client", "Linked mission", "Linked contract", "Linked invoice", "Linked ticket", "Linked payment", "Linked transfer"]);
  });
});
