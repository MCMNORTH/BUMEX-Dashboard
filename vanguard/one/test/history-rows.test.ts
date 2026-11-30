import { describe, expect, it } from "vitest";

import { activitySentence, actorName, addressRoom, detailText, isSystemRole } from "../history-rows";

// The History tab (vanguard/one/History.tsx): who acted, a detail that is only an id, a sentence no rule knows, and
// where a line of BUMEX One's log opens (audit of 2026-11-30, defects 68, 69, 70 and 73).
const fr = (f: string) => f;
const en = (_f: string, e: string) => e;
const names = new Map([["u-1", "Aïcha Ba"]]);

describe("who acted", () => {
  it("is a system session (the seeds, the server's tasks) as « Système », in the person's language", () => {
    expect(actorName("docs-seed", "system", names, fr)).toBe("Système");
    expect(actorName("smoke-seed", "admin", names, en)).toBe("System");
    expect(actorName("system", null, names, fr)).toBe("Système");
    expect(actorName("", undefined, names, en)).toBe("System");
    expect(isSystemRole("System")).toBe(true);
    expect(isSystemRole("admin")).toBe(false);
  });

  it("is a person by name; an id nobody is known by is never shown", () => {
    expect(actorName("u-1", "admin", names, fr)).toBe("Aïcha Ba");
    expect(actorName("El Havedh Mohamed Saleh", "admin", names, fr)).toBe("El Havedh Mohamed Saleh"); // load.ts put the name
    expect(actorName("0b6a1c9e-3f0e-4c1a-9a51-2b7c9f0d1e22", "admin", names, fr)).toBe("Personne inconnue");
    expect(actorName("Xy12Ab34Cd56Ef78Gh90Ij12Kl34", "staff", names, en)).toBe("Unknown person");
  });
});

describe("a line's detail", () => {
  it("never shows an id alone", () => {
    expect(detailText("0b6a1c9e-3f0e-4c1a-9a51-2b7c9f0d1e22")).toBe("");
    expect(detailText("Facture FAC-2026-001")).toBe("Facture FAC-2026-001");
    expect(detailText(null)).toBe("");
  });
});

describe("a sentence of BUMEX One's log that no rule knows", () => {
  it("is said in French from its verb, with the name it carries, never the English sentence", () => {
    expect(activitySentence("Frobnicated ticket", fr)).toBe("Action enregistrée");
    expect(activitySentence("Linked ticket Audit annuel", fr)).toBe("Liaison : Audit annuel");
    expect(activitySentence("Duplicated the project", fr)).toBe("Copie");
    expect(activitySentence("Linked ticket Audit annuel", en)).toBe("Linked ticket Audit annuel");
  });

  it("keeps the rules' sentences", () => {
    expect(activitySentence("Created project Audit 2026", fr)).toContain("Mission créée");
  });
});

describe("where a line of BUMEX One's log opens", () => {
  it("is its old address's room and record, as next.config.ts redirects it", () => {
    expect(addressRoom("/projects/p-1")).toEqual({ room: "missions", tab: "mission:p-1" });
    expect(addressRoom("/projects/p-1/workflow")).toEqual({ room: "missions", tab: "mission:p-1:rules" });
    expect(addressRoom("/tickets/t-1")).toEqual({ room: "tasks", tab: "ticket:t-1" });
    expect(addressRoom("/clients/c-1")).toEqual({ room: "clients", tab: "client:c-1" });
    expect(addressRoom("/contracts/k-1")).toEqual({ room: "clients", tab: "contract:k-1" });
    expect(addressRoom("/team/u-1")).toEqual({ room: "hr", tab: "person:u-1" });
    expect(addressRoom("/roadmap")).toEqual({ room: "missions", tab: "milestones" });
    expect(addressRoom("/documents?document=d-1")).toEqual({ room: "archives", tab: "documents" });
    expect(addressRoom("/finance/invoices")).toEqual({ room: "reports", tab: "archive" });
    expect(addressRoom("/activity")).toEqual({ room: "settings", tab: "history" });
    expect(addressRoom("/settings")).toEqual({ room: "settings", tab: "account" });
    expect(addressRoom("/somewhere")).toBeNull();
    expect(addressRoom(null)).toBeNull();
  });
});
