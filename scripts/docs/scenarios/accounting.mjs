// Part 10 · Accounting (docs/user/<lang>/accounting/*.md), as the administrator (El Havedh Mohamed Saleh) on BUMEX
// Advisory: the PCM chart, fiscal years 2026 (January–September locked, October soft-closed) and 2027, posted entries
// from every module, a draft, an entry reversed, USD items to revalue at the year end, EUR and USD rates (office.mjs).
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import * as XLSX from "xlsx";

const go = (tab) => `/vanguard?room=accounting&tab=${tab}`;
const ready = "document.querySelector('.sheet-body .card')";
const card = (s, fr, en) => ({ sel: ".card", text: s.say(fr, en), smallest: true });

// a small chart sheet to import: two new accounts and a renamed one (the export's columns)
function chartFile() {
  const file = join(tmpdir(), "bumex-docs-plan-comptable.xlsx");
  const sheet = XLSX.utils.aoa_to_sheet([
    ["Numéro", "Intitulé", "Intitulé (EN)", "Classe", "Type", "Imputable", "Dimension", "Actif"],
    ["628100", "Frais de séminaires", "Seminar costs", "6", "Charge", "oui", "", "oui"],
    ["628200", "Abonnements et documentation", "Subscriptions and documentation", "6", "Charge", "oui", "", "oui"],
    ["633100", "Honoraires et commissions", "Fees and commissions", "6", "Charge", "oui", "", "oui"],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Plan comptable");
  writeFileSync(file, XLSX.write(book, { type: "buffer", bookType: "xlsx" }));
  return file;
}

export const accounting = [
  // 10.1 a journal entry
  {
    id: "acc-entry",
    view: "wide",
    go: go("entry"),
    ready: "document.querySelector('.sheet-body .grid4')",
    act: async (s) => {
      await s.type({ within: { sel: ".field", text: s.say("Libellé", "Label") }, sel: "input" }, s.say("Sous-traitance missions de novembre", "November engagement subcontracting"));
      await s.type({ label: s.say("Compte ligne 1", "Account, line 1") }, "633100");
      await s.type({ label: s.say("Débit ligne 1", "Debit, line 1") }, "250000");
      await s.type({ label: s.say("Compte ligne 2", "Account, line 2") }, "408000");
      await s.type({ label: s.say("Crédit ligne 2", "Credit, line 2") }, "250000");
      await s.dismiss();
    },
    marks: (s) => [
      { sel: ".sheet-body .grid4", n: 1 },
      { within: ".cols > .grow", sel: "table", n: 2 },
      { sel: ".chip", text: s.say("équilibrée", "balanced"), n: 3 },
      { sel: "button", text: s.say("Garder en brouillon", "Keep as draft"), n: 4 },
      { sel: "aside.side .card", n: 5 },
    ],
  },
  // 10.2 journals and reversals
  {
    id: "acc-journals",
    view: "wide",
    go: go("journals"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    act: async (s) => {
      await s.click({ sel: "tbody tr.click", text: s.say("Sous-traitance missions d'octobre", "Sous-traitance missions d'octobre") });
      await s.wait("[...document.querySelectorAll('button')].some((b) => /^(Extourner|Reverse)$/.test(b.innerText.trim()))");
    },
    marks: (s) => [{ sel: ".chip", text: s.say("Extournée", "Reversed"), n: 1 }, { sel: "button", text: s.say("Extourner", "Reverse"), n: 2 }],
  },
  {
    id: "acc-reverse",
    go: go("journals"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    act: async (s) => {
      await s.click({ sel: "tbody tr.click", text: "Sous-traitance missions d'octobre" });
      await s.click({ sel: "button", text: s.say("Extourner", "Reverse") });
      await s.wait("document.querySelector('form.modal.ask')");
    },
    clip: { target: "form.modal.ask", pad: 24 },
  },
  // 10.3 the ledger and the trial balance
  {
    id: "acc-gl",
    view: "wide",
    go: go("gl"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    marks: (s) => [{ label: s.say("Compte", "Account") }],
  },
  {
    id: "acc-tb",
    view: "wide",
    go: go("tb"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    marks: (s) => [{ sel: "label", text: s.say("détail des comptes auxiliaires", "subsidiary account detail"), n: 1 }, { sel: "button", text: s.say("Exporter", "Export"), n: 2 }],
  },
  // 10.4 the chart of accounts
  {
    id: "acc-coa",
    view: "wide",
    go: go("coa"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    marks: (s) => [
      { within: ".cols > .grow", sel: ".card", n: 1 },
      { sel: "button", text: s.say("Exporter le plan", "Export the chart"), n: 2 },
      { sel: "button", text: s.say("Importer un fichier Excel", "Import an Excel file"), n: 3 },
      { sel: ".btn.sm", text: s.say("Comptes mouvementés", "Accounts with entries"), n: 4 },
      { sel: "aside.side .card", n: 5 },
    ],
  },
  {
    id: "acc-coa-import",
    view: "wide",
    go: go("coa"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    act: async (s) => {
      await s.upload("input[type=file]", chartFile());
      await s.wait("document.body.innerText.includes('Contrôle de l') || document.body.innerText.includes('Import check')");
    },
    clip: (s) => ({ target: card(s, "Contrôle de l'import", "Import check"), pad: 8 }),
  },
  // 10.5 journals and third-party rules
  {
    id: "acc-setup",
    view: "wide",
    go: go("setup"),
    ready,
    marks: (s) => [card(s, "Journaux comptables", "Accounting journals"), card(s, "Comptes auxiliaires des tiers", "Third-party subsidiary accounts")].map((t, i) => ({ ...t, n: i + 1 })),
  },
  // 10.6 management rules and account settings
  {
    id: "acc-rules",
    view: "wide",
    go: go("setup"),
    ready,
    clip: (s) => ({ union: [card(s, "Règles de gestion", "Management rules"), card(s, "Comptes de paramétrage", "Account settings")], pad: 8 }),
  },
  // 10.7 fiscal years and periods
  {
    id: "acc-closing",
    view: "wide",
    go: go("closing"),
    ready,
    marks: (s) => [
      { sel: "button", text: s.say("Clôturer l'exercice", "Close the fiscal year"), n: 1 },
      { within: { sel: "div", text: ["2026-10", s.say("Clôture douce", "Soft-closed")], smallest: true }, sel: "*", text: "2026-10", smallest: true, n: 2 },
      { sel: "aside.side .card", text: s.say("Exercices", "Fiscal years"), smallest: true, n: 3 },
    ],
  },
  // 10.8 exchange rates
  {
    id: "acc-rates",
    view: "wide",
    go: "/vanguard?room=settings&tab=rates",
    ready: "document.querySelector('.sheet-body tbody tr')",
    marks: (s) => [{ sel: ".sheet-body .grid4, .sheet-body .kpis", n: 1 }, card(s, "Nouveau taux", "New rate"), card(s, "Importer", "Import")].map((t, i) => ({ ...t, n: t.n ?? i + 1 })),
  },
  // 10.9 the year-end revaluation
  {
    id: "acc-revaluation",
    view: "wide",
    go: go("closing"),
    ready: "document.body.innerText.includes('Réévaluation des devises') || document.body.innerText.includes('Foreign currencies revalued')",
    // the 2026 year's revaluation (each year's card has one): its title line, then the whole block once open
    act: async (s) => {
      await s.click({ within: { sel: "div", text: [s.say("Réévaluation des devises au", "Foreign currencies revalued at"), "31/12/2026"], smallest: true }, sel: "button", text: s.say("Détail", "Details") });
      await s.sleep(400);
    },
    clip: (s) => ({ target: { sel: "div", text: [s.say("Réévaluation des devises au", "Foreign currencies revalued at"), "31/12/2026", s.say("Nature", "Kind")], smallest: true }, pad: 10 }),
  },
  // 10.10 integrity
  {
    id: "acc-integrity",
    view: "wide",
    go: go("integrity"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    clip: { target: ".sheet-body .card", pad: 8 },
  },
];
