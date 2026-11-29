// Part 8 · Treasury (docs/user/<lang>/bank/*.md), as the administrator (El Havedh Mohamed Saleh) on BUMEX Advisory.
// The office (office.mjs) has the MRU account « BMCI · compte courant » with lines of every kind (a receipt to match,
// bank fees and rent caught by rules, a cheque to assign, two internal transfers, a supplier payment, one line in
// suspense, one reconciled), a USD account, the cash desk « Caisse siège » and a loan with an overdue instalment.

const row = (text) => ({ sel: "tbody tr", text });
const inRow = (text, s, fr, en) => ({ within: row(text), sel: "button", text: s.say(fr, en) });
const panel = 'td[colspan="5"]'; // the inline assignment panel under a line
const pick = async (s, trigger, option) => {
  await s.click(trigger, { wait: 300 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 300 });
};
// the account whose lines show, in the Reconciliation and Import toolbars
const account = (s, name) => pick(s, { within: ".sheet-body", sel: "button.vsel" }, name);
const view = (s, fr, en) => s.click({ sel: ".sheet-body .btn.sm", text: s.say(fr, en) });
const recon = "/vanguard?room=bank&tab=recon";
const ready = "document.querySelector('.sheet-body tbody tr')";

export const bank = [
  // 8.1 accounts
  {
    id: "bank-accounts",
    view: "wide",
    go: "/vanguard?room=bank&tab=accounts",
    ready,
    marks: (s) => [
      { within: row("compte courant"), sel: "button[aria-pressed]", n: 1 },
      { sel: "th", text: s.say("Solde comptable", "Book balance"), n: 2 },
      { sel: "th", text: s.say("Rapprochement", "Reconciliation"), n: 3 },
      { sel: ".btn.sm.primary", text: s.say("Nouveau compte bancaire", "New bank account"), n: 4 },
    ],
    clip: { target: ".sheet-body", pad: 0 },
  },
  {
    id: "bank-account-form",
    go: "/vanguard?room=bank&tab=accounts",
    ready,
    act: (s) => s.click({ sel: ".btn.sm.primary", text: s.say("Nouveau compte bancaire", "New bank account") }),
    clip: { target: "aside.side", pad: 8 },
  },
  // 8.2 import
  {
    id: "bank-import",
    view: "wide",
    go: "/vanguard?room=bank&tab=import",
    ready: "document.querySelector('.sheet-body textarea')",
    act: async (s) => {
      await account(s, "compte courant");
      await s.click({ sel: ".sheet-body button", text: s.say("Exemple", "Example") });
    },
    marks: (s) => [
      { within: ".sheet-body", sel: "button.vsel", n: 1 },
      { sel: ".sheet-body textarea", n: 2 },
      { sel: "aside.side .card", n: 3 },
      { sel: ".sheet-body .btn.primary", text: s.say("Importer", "Import"), n: 4 },
    ],
    clip: { target: ".sheet-body", pad: 0 },
  },
  // 8.3 reconciling
  {
    id: "bank-recon",
    view: "wide",
    go: recon,
    ready,
    act: (s) => account(s, "compte courant"),
    marks: (s) => [
      { sel: ".sheet-body .btn.sm", text: s.say("À traiter", "To process"), n: 1 },
      { sel: "th", text: s.say("Proposition", "Suggestion"), n: 2 },
      { sel: ".sheet-body .btn.sm", text: s.say("Comptabiliser par les règles", "Post by rules"), n: 3 },
    ],
    clip: { target: ".sheet-body .card", pad: 4 },
  },
  {
    id: "bank-recon-done",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await view(s, "Rapprochées", "Reconciled");
    },
    clip: { target: ".sheet-body .card", pad: 4 },
  },
  // what a posting button shows before it posts (asked on 2026-11-29: nothing posts in one click)
  {
    id: "bank-confirm",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await s.click({ sel: ".sheet-body .btn.sm", text: s.say("Comptabiliser par les règles", "Post by rules") });
      await s.wait("document.querySelector('form.modal.ask')");
    },
    clip: { target: "form.modal.ask", pad: 16 },
  },
  // 8.4 assigning a line
  {
    id: "bank-assign",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await s.click(inRow("CERTIFICATION CHEQUE", s, "Affecter", "Assign"));
      await s.type({ within: panel, label: s.say("Compte", "Account") }, "635000");
      await s.dismiss();
    },
    marks: (s) => [{ within: panel, label: s.say("Compte", "Account"), n: 1 }, { within: panel, label: s.say("Tiers", "Third party"), n: 2 }, { within: panel, sel: "label", text: s.say("Créer une règle", "Create a rule"), n: 3 }],
    clip: { union: [row("CERTIFICATION CHEQUE"), panel], pad: 8 },
  },
  {
    id: "bank-assign-split",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await s.click(inRow("LOYER", s, "Affecter", "Assign"));
      await s.type({ within: panel, label: s.say("Compte", "Account") }, "620000");
      await s.type({ within: panel, label: s.say("Montant ligne 1", "Amount line 1") }, "135000");
      await s.click({ within: panel, sel: "button", text: s.say("+ répartir", "+ split") });
      await s.type({ within: panel, label: s.say("Libellé ligne 2", "Description line 2") }, s.say("Assurance des bureaux", "Office insurance"));
      const accounts = await s.tab.evaluate(`[...document.querySelectorAll('${panel} [aria-label="${s.say("Compte", "Account")}"]')].length`);
      if (accounts >= 2) await s.tab.evaluate(`(() => { const e = [...document.querySelectorAll('${panel} [aria-label="${s.say("Compte", "Account")}"]')][1]; e.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, '623000'); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.blur(); return true; })()`);
      await s.dismiss();
    },
    clip: { union: [row("LOYER"), panel], pad: 8 },
  },
  {
    id: "bank-assign-supplier",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await s.click(inRow("CABINET HORIZON", s, "Affecter", "Assign"));
      await s.click({ within: panel, sel: "button", text: s.say("Facture fournisseur", "Supplier invoice") });
      await s.sleep(400);
    },
    clip: { union: [row("CABINET HORIZON"), panel], pad: 8 },
  },
  // 8.5 internal transfers
  {
    id: "bank-transfer-same",
    view: "wide",
    go: recon,
    ready,
    act: (s) => account(s, "compte courant"),
    marks: (s) => [{ within: row("VERSEMENT ESPECES"), sel: "button", text: s.say("Virement depuis Caisse", "Transfer from Caisse") }],
    clip: { target: row("VERSEMENT ESPECES"), pad: 10 },
  },
  {
    id: "bank-transfer-fx",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await s.click(inRow("CESSION USD", s, "Virement depuis BMCI · compte USD", "Transfer from BMCI · compte USD"));
      await s.wait(`document.querySelector('${panel}')`);
      await pick(s, { within: { within: panel, sel: ".field", text: s.say("Sa ligne de relevé", "Its statement line") }, sel: "button.vsel" }, "CESSION USD");
      await s.sleep(400);
    },
    clip: { union: [row("CESSION USD"), panel], pad: 8 },
  },
  // 8.6 rules
  {
    id: "bank-rules",
    view: "wide",
    go: "/vanguard?room=bank&tab=rules",
    ready: "document.querySelector('aside.side')",
    act: async (s) => {
      await s.type({ within: { within: "aside.side", sel: ".field", text: s.say("Le libellé contient", "Description contains") }, sel: "input" }, "CERTIFICATION CHEQUE");
      await s.type({ within: "aside.side", label: s.say("Compte", "Account") }, "635000");
      await s.type({ within: { within: "aside.side", sel: ".field", text: s.say("Nom", "Name") }, sel: "input" }, s.say("Frais de certification", "Certification fees"));
      await s.dismiss();
    },
    marks: [{ sel: "aside.side .card", n: 2 }, { within: ".cols > .grow", sel: ".card", n: 1 }],
    clip: { target: ".sheet-body", pad: 0 },
  },
  // 8.7 suspense
  {
    id: "bank-suspense",
    view: "wide",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await view(s, "En attente", "In suspense");
      await s.click(inRow("88412", s, "Reclasser", "Reclassify"));
      await s.type({ within: panel, label: s.say("Compte", "Account") }, "638000");
      await s.dismiss();
    },
    clip: { target: ".sheet-body .card", pad: 4 },
  },
  // 8.8 undoing
  {
    id: "bank-unmatch",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await view(s, "Rapprochées", "Reconciled");
      await s.click(inRow("OASIS", s, "Dérapprocher", "Unmatch"));
      await s.wait("document.querySelector('form.modal.ask')");
    },
    clip: { target: "form.modal.ask", pad: 24 },
  },
  {
    id: "bank-delete-line",
    go: recon,
    ready,
    act: async (s) => {
      await account(s, "compte courant");
      await s.click(inRow("CERTIFICATION CHEQUE", s, "Supprimer", "Delete"));
      await s.wait("document.querySelector('.modal[role=dialog]')");
      await s.type(".modal textarea", s.say("Ligne importée deux fois", "Line imported twice"));
    },
    clip: { target: ".modal[role=dialog]", pad: 24 },
  },
  // 8.9 forecast
  {
    id: "bank-forecast",
    view: "wide",
    go: "/vanguard?room=bank&tab=forecast",
    ready: "document.querySelector('svg[role=img]')",
    clip: { target: ".sheet-body", pad: 0 },
  },
  // 8.10 loans
  {
    id: "bank-loans",
    view: "wide",
    go: "/vanguard?room=bank&tab=loans",
    ready,
    act: async (s) => {
      await s.click(row("BMCI-PRET"));
      await s.wait("[...document.querySelectorAll('button')].some((b) => /^(Régler|Pay)$/.test(b.innerText.trim()))");
    },
    marks: (s) => [{ sel: ".grid4", n: 1 }, { sel: "tbody tr.sel", n: 2 }, { sel: "button", text: s.say("Régler", "Pay"), n: 3 }],
  },
  {
    id: "bank-loan-new",
    view: "wide",
    go: "/vanguard?room=bank&tab=loans",
    ready,
    act: async (s) => {
      await s.click({ sel: ".btn.sm.primary", text: s.say("Nouvel emprunt", "New loan") });
      await s.type({ within: { sel: ".field", text: s.say("Prêteur", "Lender") }, sel: "input" }, "Banque Populaire de Mauritanie");
      await s.type({ within: { sel: ".field", text: s.say("Référence du contrat", "Contract reference") }, sel: "input" }, "BPM-2026-331");
      await s.type({ within: { sel: ".field", text: s.say("Montant emprunté", "Amount borrowed") }, sel: "input" }, "2500000");
      await s.sleep(500);
    },
    clip: { target: ".sheet-body", pad: 0 },
  },
];
