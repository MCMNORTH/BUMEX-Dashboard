import { describe, expect, it } from "vitest";

import { validateProjectValues } from "../form";
import type { ProjectFormValues } from "@/types/project";

// A mission's form refuses in its own words: the fields as the form labels them (« Nom de la mission »,
// « Responsable », « Échéance », « Honoraires »), not BUMEX One's project page (2026-11-29).
const mission: ProjectFormValues = {
  name: "Audit légal 2026", client_id: "k1", description: "Audit des comptes", owner_id: "awa", status: "active", start_date: "2026-01-01",
  end_date: "2026-06-30", budget_amount: "900000", priority: "medium", project_kind: "client_mission", manual_progress: "",
};

describe("the mission form's refusals", () => {
  it("name the form's fields, in the person's language", () => {
    expect(validateProjectValues({ ...mission, name: "" }, "fr")).toBe("Le nom de la mission, le responsable, le statut et le type sont obligatoires.");
    expect(validateProjectValues({ ...mission, name: "" }, "en")).toBe("The mission name, the lead, the status and the type are required.");
    expect(validateProjectValues({ ...mission, end_date: "2025-12-31" }, "fr")).toBe("L’échéance doit être après le début.");
    expect(validateProjectValues({ ...mission, budget_amount: "beaucoup" }, "en")).toBe("The fee must be a number.");
    expect(validateProjectValues({ ...mission, description: "" }, "fr")).toMatch(/^Ajoutez une description de la mission/);
    expect(validateProjectValues({ ...mission, manual_progress: "120" }, "fr")).toBe("L’avancement (%) est un nombre entier de 0 à 100.");
  });

  it("let an internal mission go without a client, not a client mission", () => {
    expect(validateProjectValues({ ...mission, client_id: "" }, "fr")).toMatch(/^Choisissez le client de la mission/);
    expect(validateProjectValues({ ...mission, client_id: "", project_kind: "internal_tool" }, "fr")).toBeNull();
    expect(validateProjectValues(mission, "fr")).toBeNull();
  });

  it("never say « projet » or “project”", () => {
    const refusals = [{ name: "" }, { client_id: "" }, { description: "" }, { end_date: "2025-01-01" }, { budget_amount: "x" }, { manual_progress: "x" }]
      .flatMap((patch) => (["fr", "en"] as const).map((locale) => validateProjectValues({ ...mission, ...patch }, locale) ?? ""));
    expect(refusals.filter((r) => /proje[ct]/i.test(r))).toEqual([]);
  });
});
