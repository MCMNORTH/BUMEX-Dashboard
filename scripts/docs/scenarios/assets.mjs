// Part 11 · Fixed assets (docs/user/<lang>/assets/*.md), as the administrator (El Havedh Mohamed Saleh) on BUMEX
// Advisory: three categories (IT, vehicles, furniture), four assets (the server bought through the bank, the vehicle taken
// over with its depreciation so far), the 2026 depreciation not yet posted (office.mjs).

const go = (tab) => `/vanguard?room=assets&tab=${tab}`;
const ready = "document.querySelector('.sheet-body tbody tr')";
const field = (s, fr, en, sel = "input") => ({ within: { sel: ".field", text: s.say(fr, en) }, sel });
const pick = async (s, trigger, option) => {
  await s.click(trigger, { wait: 300 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 300 });
};

export const assets = [
  // 11.1 categories
  {
    id: "assets-categories",
    view: "wide",
    go: go("categories"),
    ready,
    act: async (s) => {
      await s.type(field(s, "Code (clé de paramétrage)", "Code (settings key)"), "SOFTWARE");
      await s.type(field(s, "Nom", "Name"), s.say("Logiciels et licences", "Software and licences"));
      await s.dismiss();
    },
    marks: (s) => [
      { within: ".cols > .grow", sel: ".card", n: 1 },
      { sel: "aside.side label", text: s.say("Non amortissable", "Not depreciable"), n: 2 },
      { sel: "aside.side .btn.primary", n: 3 },
    ],
  },
  // 11.2 recording an asset
  {
    id: "assets-new",
    view: "wide",
    go: go("new"),
    ready: "document.querySelector('.sheet-body form')",
    act: async (s) => {
      await s.type(field(s, "Désignation", "Name"), s.say("Imprimante multifonction", "Multifunction printer"));
      await s.type(field(s, "N° de série", "Serial number"), "MFP-2026-11");
      await s.type(field(s, "Valeur d'acquisition", "Acquisition cost"), "450000");
      await s.type(field(s, "Localisation", "Location"), s.say("Siège · accueil", "Head office · reception"));
      await pick(s, field(s, "Écriture d'acquisition", "Acquisition entry", "button.vsel"), s.say("banque C", "bank Cr"));
      await s.type(field(s, "TVA déductible", "Deductible VAT"), "72000");
      await s.dismiss();
    },
    marks: (s) => [
      { within: ".sheet-body form", sel: ".card", n: 1 },
      { within: { sel: ".field", text: s.say("Écriture d'acquisition", "Acquisition entry") }, sel: "button.vsel", n: 2 },
      { sel: "aside.side .card", n: 3 },
      { sel: "button[type=submit]", n: 4 },
    ],
  },
  // 11.3 the register and an asset's sheet
  {
    id: "assets-register",
    view: "wide",
    go: go("register"),
    ready,
  },
  {
    id: "assets-sheet",
    view: "wide",
    go: go("register"),
    ready,
    act: async (s) => {
      await s.click({ sel: ".sheet-body tbody tr", text: s.say("Véhicule de liaison", "Véhicule de liaison") });
      await s.wait("document.body.innerText.includes('Plan d') || document.body.innerText.includes('Depreciation schedule')");
    },
    marks: (s) => [{ sel: ".sheet-body .btn", text: s.say("Modifier", "Edit"), n: 1 }, { sel: "aside.side .card", n: 2 }],
  },
  // 11.3 disposing of an asset: the card filled in, then a disposed asset's card (the printer sold in October)
  {
    id: "assets-dispose",
    view: "wide",
    go: go("register"),
    ready,
    act: async (s) => {
      await s.click({ sel: ".sheet-body tbody tr", text: "Mobilier de l'open space" });
      await s.wait("document.querySelector('aside.side .card') && document.body.innerText.match(/Céder ou mettre au rebut|Dispose or scrap/)");
      await s.type({ within: { within: "aside.side", sel: ".field", text: s.say("Prix de cession", "Sale price") }, sel: "input" }, "600000");
      await s.type({ within: { within: "aside.side", sel: ".field", text: s.say("Motif", "Reason") }, sel: "input" }, s.say("Revendu au déménagement", "Sold on the move"));
      await s.dismiss();
    },
    marks: (s) => [{ sel: "aside.side .card", text: s.say("Céder ou mettre au rebut", "Dispose or scrap"), smallest: true }],
  },
  {
    id: "assets-disposed",
    view: "wide",
    go: go("register"),
    ready,
    act: async (s) => {
      await s.click({ sel: ".sheet-body tbody tr", text: "Imprimante laser" });
      await s.wait("document.body.innerText.match(/Annuler la cession|Cancel the disposal/)");
    },
    clip: { target: "aside.side > .card:first-child", pad: 8 },
  },
  // 11.4 the year's depreciation
  {
    id: "assets-yearend",
    view: "wide",
    go: go("yearend"),
    ready,
    marks: [{ sel: ".sheet-body .grid4", n: 1 }, { sel: "aside.side .btn.primary", n: 2 }],
  },
];
