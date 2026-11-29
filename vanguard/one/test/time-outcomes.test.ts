import { describe, expect, it } from "vitest";

import { approveOutcome, remindOutcome, returnOutcome } from "../time-outcomes";

// The review says what the server did (asked on 2026-11-29: "Rappel envoyé" when no reminder went out).
const fr = (f: string) => f;
const en = (_f: string, e: string) => e;

describe("the review's outcomes", () => {
  it("approving: done, partly done, or nothing to approve", () => {
    expect(approveOutcome({ success: true, approved: 1, asked: 1 }, fr)).toEqual({ kind: "ok", text: "Feuille validée" });
    expect(approveOutcome({ success: true, approved: 3, asked: 3 }, en)).toEqual({ kind: "ok", text: "3 timesheet(s) approved" });
    expect(approveOutcome({ success: true, approved: 2, asked: 3 }, fr).text).toBe("2 feuille(s) validée(s) sur 3 : les autres n’étaient plus à valider.");
    expect(approveOutcome({ success: true, approved: 0, asked: 1 }, fr)).toEqual({ kind: "info", text: "Cette feuille n’est plus à valider : rien n’a changé." });
    expect(approveOutcome({ success: true, approved: 0, asked: 2 }, en).kind).toBe("info");
    expect(approveOutcome({ error: "forbidden" }, en)).toEqual({ kind: "error", text: "You do not review this person's timesheets: nothing changed." });
  });

  it("returning: returned, an approved week reopened, or nothing to return", () => {
    expect(returnOutcome({ success: true, reopened: false }, fr)).toEqual({ kind: "ok", text: "Feuille retournée" });
    expect(returnOutcome({ success: true, reopened: true }, en)).toEqual({ kind: "ok", text: "Approved timesheet reopened and returned" });
    expect(returnOutcome({ error: "not_returnable" }, fr).kind).toBe("info");
    expect(returnOutcome({ error: "reason" }, en)).toEqual({ kind: "error", text: "Give a reason of 3 to 500 characters." });
    expect(returnOutcome({ error: "unavailable" }, fr).kind).toBe("error");
  });

  it("reminding: sent, already today, or the week is sent", () => {
    expect(remindOutcome({ success: true }, fr)).toEqual({ kind: "ok", text: "Rappel envoyé" });
    expect(remindOutcome({ error: "already" }, fr)).toEqual({ kind: "info", text: "Déjà relancé aujourd’hui" });
    expect(remindOutcome({ error: "already" }, en)).toEqual({ kind: "info", text: "Already reminded today" });
    expect(remindOutcome({ error: "sent" }, en)).toEqual({ kind: "info", text: "This timesheet is already sent: no reminder." });
    expect(remindOutcome({ error: "invalid" }, fr).kind).toBe("error");
  });
});
