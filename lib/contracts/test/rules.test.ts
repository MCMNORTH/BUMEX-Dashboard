import { afterEach, describe, expect, it, vi } from "vitest";

import { canEditContracts, contractRefusals, contractSaveFailure, getDaysUntil, getRenewalState, parseContractAmount, validateContract } from "../rules";
import { Refusal } from "@/lib/i18n/refusal";
import type { AppRole } from "@/types/auth";
import type { ContractFormValues } from "@/types/contract";

// A contract's renewal, who writes contracts and their refusals (audit of 2026-11-29, defects 38 and 39).
const today = new Date(2026, 10, 29, 15, 30); // 29 November 2026, in the afternoon, where the test runs

describe("a contract's renewal", () => {
  it("counts days in the person's calendar", () => {
    expect(getDaysUntil("2026-11-29", today)).toBe(0);
    expect(getDaysUntil("2026-11-30", today)).toBe(1);
    expect(getDaysUntil("2026-11-28", today)).toBe(-1);
    expect(getDaysUntil("2027-01-28", today)).toBe(60);
    expect(getDaysUntil(null, today)).toBeNull();
  });

  it("is to renew within 30 days, expired once past, scheduled further", () => {
    expect(getRenewalState({ status: "active", renewal_date: "2026-12-15" }, today)).toBe("renewing_soon");
    expect(getRenewalState({ status: "active", renewal_date: "2027-03-01" }, today)).toBe("scheduled");
    expect(getRenewalState({ status: "signed", end_date: "2026-10-01" }, today)).toBe("expired");
    expect(getRenewalState({ status: "expired", end_date: "2027-10-01" }, today)).toBe("expired");
    expect(getRenewalState({ status: "draft" }, today)).toBe("none");
    // the renewal date first, the end date failing it
    expect(getRenewalState({ status: "active", renewal_date: "2027-03-01", end_date: "2026-01-01" }, today)).toBe("scheduled");
  });

  it("has nothing to renew once archived or cancelled, whatever its dates (not « à renouveler », not « expiré »)", () => {
    expect(getRenewalState({ status: "archived", end_date: "2026-10-01" }, today)).toBe("none");
    expect(getRenewalState({ status: "cancelled", renewal_date: "2026-12-01" }, today)).toBe("none");
  });
});

describe("who writes contracts", () => {
  it("the administrators and the managers (the database judges which ones)", () => {
    expect((["admin", "manager", "supervisor", "employee", "shareholder"] as AppRole[]).filter((r) => canEditContracts(r))).toEqual(["admin", "manager"]);
  });
});

describe("a contract's form, checked in the person's language", () => {
  const form = (patch: Partial<ContractFormValues> = {}): ContractFormValues => ({
    title: "Audit 2026", contract_number: "", client_id: "k1", project_id: "", status: "draft", contract_type: "audit", start_date: "", end_date: "",
    signed_date: "", renewal_date: "", amount: "", currency: "MRU", payment_terms: "", responsible_user_id: "", notes: "", ...patch,
  });

  it("takes an amount as French writes it", () => {
    expect(parseContractAmount("900 000")).toBe(900000);
    expect(parseContractAmount("1 250,50")).toBe(1250.5);
    expect(parseContractAmount("1250.5")).toBe(1250.5);
    expect(parseContractAmount("")).toBeNull();
    expect(validateContract(form({ amount: "900 000" }), "fr")).toBeNull();
    expect(validateContract(form({ amount: "beaucoup" }), "fr")).toBe("Le montant doit être un nombre positif (par exemple 900 000 ou 1 250,50).");
    expect(validateContract(form({ amount: "-5" }), "en")).toBe("Amount must be a positive number (for example 900000 or 1250.50).");
  });

  it("names what is missing or out of order", () => {
    expect(validateContract(form({ title: "" }), "fr")).toBe("Le titre, le client, le statut, le type de contrat et la devise sont obligatoires.");
    expect(validateContract(form({ client_id: "" }), "en")).toBe("Title, client, status, contract type, and currency are required.");
    expect(validateContract(form({ start_date: "2026-12-01", end_date: "2026-11-01" }), "fr")).toBe("La date de fin doit suivre la date de début.");
    expect(validateContract(form({ start_date: "2026-12-01", signed_date: "2026-12-02" }), "fr")).toBe("La date de signature ne peut pas suivre la date de début.");
    expect(validateContract(form({ start_date: "2026-12-01", end_date: "2027-12-01", signed_date: "2026-11-20" }), "fr")).toBeNull();
  });
});

describe("a contract's refusals, never « Serveur injoignable »", () => {
  afterEach(() => vi.restoreAllMocks());

  it("says a duplicate title for the same client", () => {
    const duplicate = Object.assign(new Error('duplicate key value violates unique constraint "contract_client_title_uq"'), { code: "23505", constraint: "contract_client_title_uq" });
    expect(contractSaveFailure(duplicate, "fr", "Audit 2026")).toBe("Ce client a déjà un contrat intitulé « Audit 2026 » : choisissez un autre titre.");
    expect(contractSaveFailure(duplicate, "en", "Audit 2026")).toBe('This client already has a contract titled "Audit 2026": choose another title.');
  });

  it("says a row-level security refusal as the manager's scope", () => {
    const rls = Object.assign(new Error('new row violates row-level security policy for table "contract"'), { code: "42501" });
    expect(contractSaveFailure(rls, "fr", "X")).toBe(contractRefusals.outOfScope("fr"));
    expect(contractSaveFailure(rls, "en", "X")).toBe(contractRefusals.outOfScope("en"));
  });

  it("shows a service's refusal as it is, anything else plainly", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(contractSaveFailure(new Refusal("Refusé."), "en", "X")).toBe("Refusé.");
    expect(contractSaveFailure(new Error("timeout"), "fr", "X")).toBe("Le contrat n’a pas pu être enregistré.");
  });

  it("has every refusal in both languages", () => {
    for (const [key, say] of Object.entries(contractRefusals)) {
      expect(say("fr", "X"), key).not.toBe(say("en", "X"));
    }
  });
});
