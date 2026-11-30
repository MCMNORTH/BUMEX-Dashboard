import { describe, expect, it } from "vitest";

import { NOTE_BODY_MIN, NOTE_TITLE_MIN, noteIsComplete, noteRefusals, validateNoteValues } from "../rules";

// An internal note's checks, in the person's language, and its rule shown beside the form (audit of 2026-11-29, defect 41).
describe("an internal note", () => {
  it("needs a title of 3 characters and a text of 10", () => {
    expect([NOTE_TITLE_MIN, NOTE_BODY_MIN]).toEqual([3, 10]);
    expect(noteIsComplete("Bon", "Dix lettres")).toBe(true);
    expect(noteIsComplete("Ok", "Dix lettres")).toBe(false);
    expect(noteIsComplete("Bon", "Court")).toBe(false);
    expect(noteIsComplete("  Bon  ", "   neuf car   ")).toBe(false);
  });

  it("says what is missing in French or in English", () => {
    expect(validateNoteValues("", "x", "fr")).toEqual({ error: "Le titre de la note est obligatoire." });
    expect(validateNoteValues("Ok", "x", "fr")).toEqual({ error: "Le titre de la note est trop court (3 caractères au moins)." });
    expect(validateNoteValues("Bon", " ", "fr")).toEqual({ error: "Le texte de la note est obligatoire." });
    expect(validateNoteValues("Bon", "Court", "fr")).toEqual({ error: "Le texte de la note est trop court (10 caractères au moins)." });
    expect(validateNoteValues("Ok", "x", "en")).toEqual({ error: "Note title is too short (3 characters at least)." });
    expect(validateNoteValues("Bon", "Court")).toEqual({ error: "Note body is too short (10 characters at least)." });
    expect(validateNoteValues("Bon", "Dix lettres", "fr")).toBeNull();
  });

  it("has every refusal in both languages", () => {
    for (const [key, say] of Object.entries(noteRefusals)) {
      expect(say("fr"), key).not.toBe(say("en"));
    }
  });
});
