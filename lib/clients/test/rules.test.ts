import { afterEach, describe, expect, it, vi } from "vitest";

import { canCreateClients, canManageClient, clientRefusals, clientSaveFailure } from "../rules";
import { Refusal } from "@/lib/i18n/refusal";
import type { AppRole } from "@/types/auth";

// Who writes a client's relationship record: one rule for the Clients room's buttons, the server actions and the
// database (work.client's policy, 0008/0011): an ERP accountant (BUMEX One "employee") saw « Nouveau client » and
// was sent to My day on saving (audit of 2026-11-29, defects 32 and 33).
const ROLES: AppRole[] = ["admin", "manager", "supervisor", "employee", "shareholder"];

describe("who writes a client", () => {
  it("creates: the administrators and the managers, nobody else", () => {
    expect(ROLES.filter((r) => canCreateClients(r))).toEqual(["admin", "manager"]);
    expect(canCreateClients(null)).toBe(false);
  });

  it("edits and archives: an administrator any client, a manager the ones they are account manager of", () => {
    expect(canManageClient("admin", "someone", "me")).toBe(true);
    expect(canManageClient("admin", null, "me")).toBe(true);
    expect(canManageClient("manager", "me", "me")).toBe(true);
    expect(canManageClient("manager", "someone", "me")).toBe(false);
    expect(canManageClient("manager", null, "me")).toBe(false);
    expect(canManageClient("manager", "", "")).toBe(false);
    // an employee (an ERP accountant) is never one, even as the account manager: the database refuses them
    expect(canManageClient("employee", "me", "me")).toBe(false);
    expect(canManageClient("supervisor", "me", "me")).toBe(false);
    expect(canManageClient("shareholder", "me", "me")).toBe(false);
  });
});

describe("a client's refusals, in the person's language", () => {
  afterEach(() => vi.restoreAllMocks());

  it("says the database's duplicate name, never its text", () => {
    const duplicate = Object.assign(new Error('duplicate key value violates unique constraint "client_name_uq"'), { code: "23505", constraint: "client_name_uq" });
    expect(clientSaveFailure(duplicate, "fr", "SNIM", false)).toBe("Un client nommé « SNIM » existe déjà : choisissez un autre nom, ou ouvrez sa fiche.");
    expect(clientSaveFailure(duplicate, "en", "SNIM", false)).toBe('A client named "SNIM" already exists: choose another name, or open its page.');
    // the constraint named only in the message (another driver)
    const bare = Object.assign(new Error('duplicate key value violates unique constraint "client_name_uq"'), { code: "23505" });
    expect(clientSaveFailure(bare, "fr", "SNIM", true)).toMatch(/^Un client nommé « SNIM » existe déjà/);
  });

  it("says a row-level security refusal as the ownership rule it is", () => {
    const rls = Object.assign(new Error('new row violates row-level security policy for table "client"'), { code: "42501" });
    expect(clientSaveFailure(rls, "fr", "X", false)).toBe(clientRefusals.notOwnCreate("fr"));
    expect(clientSaveFailure(rls, "en", "X", true)).toBe(clientRefusals.notOwnEdit("en"));
  });

  it("shows a service's refusal as it is, and anything else plainly", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(clientSaveFailure(new Refusal(clientRefusals.cannotEditThis("fr")), "en", "X", true)).toBe(clientRefusals.cannotEditThis("fr"));
    expect(clientSaveFailure(new Error("connection terminated"), "fr", "X", false)).toBe("Le client n’a pas pu être enregistré.");
    expect(clientSaveFailure(new Error("connection terminated"), "en", "X", false)).toBe("The client could not be saved.");
  });

  it("has every refusal in both languages", () => {
    for (const [key, say] of Object.entries(clientRefusals)) {
      const fr = say("fr", "X");
      const en = say("en", "X");
      expect(fr, key).not.toBe(en);
      expect(fr, key).not.toMatch(/\b(the|you|cannot|only)\b/i);
    }
  });
});
