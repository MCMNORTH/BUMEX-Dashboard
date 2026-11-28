// Part 7 · Receipts and matching (docs/user/<lang>/receipts/*.md), as the administrator (El Havedh Mohamed Saleh) (an administrator) on BUMEX
// Advisory. The office (office.mjs) has: Oasis paid in full; Sahara 300 short and an advance of 200 000 not lettered;
// Oasis overpaid by 200; Atlas's WHT invoice paid in part (beyond the 500 threshold).

const inSide = (s, fr, en, sel) => ({ within: { within: "aside.side", sel: ".field", text: s.say(fr, en) }, sel });
const pick = async (s, trigger, option) => {
  await s.click(trigger, { wait: 300 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 300 });
};
const card = (s, fr, en) => ({ sel: ".card", text: s.say(fr, en) });

export const receipts = [
  // 7.1 recording a receipt
  {
    id: "receipts-form",
    view: "wide",
    go: "/vanguard?room=clients&tab=payments",
    ready: "document.querySelector('aside.side')",
    act: async (s) => {
      await pick(s, inSide(s, "Client", "Client", "button.vsel"), "Atlas Énergie SA");
      await s.type(inSide(s, "Montant reçu", "Amount received", "input"), "540000");
      await s.type(inSide(s, "Référence", "Reference", "input"), "VIR ATLAS 2811");
      await s.click({ sel: "aside.side button", text: s.say("Répartir", "Spread") });
    },
    marks: (s) => [
      { within: "aside.side", sel: ".grid2, .field", n: 1 },
      { within: "aside.side", sel: "table", n: 2 },
      { sel: "aside.side button", text: s.say("Répartir", "Spread"), n: 3 },
      { sel: "aside.side button", text: s.say("Enregistrer l'encaissement", "Save receipt"), n: 4 },
    ],
    clip: { target: "aside.side", pad: 10 },
  },
  {
    id: "receipts-from-invoice",
    view: "wide",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('tbody tr')",
    marks: (s) => [{ within: { sel: "tbody tr", text: "WHT 7" }, sel: "button", text: s.say("Encaisser", "Record payment") }],
    clip: { target: { sel: "tbody tr", text: "WHT 7" }, pad: 12, extendDown: 0 },
  },
  {
    id: "receipts-list",
    view: "wide",
    go: "/vanguard?room=clients&tab=payments",
    ready: "document.querySelector('.grow tbody tr')",
    marks: (s) => [{ sel: ".btn.sm", text: s.say("Non lettrés", "Not lettered") }],
    clip: { target: ".cols > .grow", pad: 4 },
  },
  // 7.2 lettering later, unlettering
  {
    id: "receipts-letter-later",
    view: "wide",
    go: "/vanguard?room=clients&tab=payments",
    ready: "document.querySelector('.grow tbody tr')",
    act: async (s) => {
      await s.click({ sel: ".btn.sm", text: s.say("Non lettrés", "Not lettered") });
      await s.click({ within: { sel: "tbody tr", text: ["Sahara", s.say("Lettrer", "Letter")] }, sel: "button", text: s.say("Lettrer", "Letter") });
      await s.sleep(500);
    },
    clip: { target: ".cols > .grow", pad: 4 },
  },
  {
    id: "receipts-unletter",
    view: "wide",
    go: "/vanguard?room=clients&tab=payments",
    ready: "document.querySelector('.grow tbody tr')",
    act: async (s) => {
      await s.click({ sel: "tbody tr", text: ["Groupe Oasis", "2026"] }); // a receipt's row (it has a date), not a difference's
      await s.wait("[...document.querySelectorAll('button')].some((b) => /Délettrer|Unletter/.test(b.innerText))");
    },
    marks: (s) => [{ sel: "button", text: s.say("Délettrer", "Unletter") }],
    clip: { target: ".cols > .grow", pad: 4 },
  },
  // 7.3 settlement differences
  {
    id: "receipts-differences",
    view: "wide",
    go: "/vanguard?room=clients&tab=payments",
    ready: "document.body.innerText.includes('Écarts de règlement') || document.body.innerText.includes('Settlement differences')",
    marks: (s) => [{ sel: "button", text: s.say("En perte", "As a loss") }, { sel: "button", text: s.say("En produit", "As income") }],
    clip: (s) => ({ target: card(s, "Écarts de règlement", "Settlement differences"), pad: 8 }),
  },
  {
    id: "receipts-beyond",
    go: "/vanguard?room=clients&tab=payments",
    ready: "document.body.innerText.includes('Écarts de règlement') || document.body.innerText.includes('Settlement differences')",
    act: async (s) => {
      await s.click({ sel: "button", text: s.say("Solder un écart au-delà du seuil", "Settle a difference beyond the threshold") });
      await s.click({ sel: "button", text: s.say("Solder avec écart", "Settle with a difference") });
      await s.type({ within: { sel: ".field", text: s.say("Motif (obligatoire)", "Reason (required)") }, sel: "input" }, s.say("Frais retenus par la banque du client", "Fees kept by the client's bank"));
    },
    marks: (s) => [{ within: { sel: ".field", text: s.say("Motif (obligatoire)", "Reason (required)") }, sel: "input" }],
    clip: (s) => ({ target: card(s, "Écarts de règlement", "Settlement differences"), pad: 8 }),
  },
  {
    id: "receipts-tolerance",
    go: "/vanguard?room=accounting&tab=setup",
    ready: "document.body.innerText.includes('Règles de gestion') || document.body.innerText.includes('Management rules')",
    marks: (s) => [{ within: card(s, "Règles de gestion", "Management rules"), sel: ".field" }],
    clip: (s) => ({ target: card(s, "Règles de gestion", "Management rules"), pad: 8 }),
  },
];
