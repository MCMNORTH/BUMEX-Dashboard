// Part 9 · Suppliers (docs/user/<lang>/suppliers/*.md) and part 13 · Tax (docs/user/<lang>/tax/*.md), as the
// administrator (El Havedh Mohamed Saleh) on BUMEX Advisory: four suppliers, an invoice entered by Mariem waiting for a
// manager's approval (CH-2026-91), a consultant's invoice bearing the 3 % withholding (ES-14), the customers' 7 % WHT
// (office.mjs).

const sup = (tab) => `/vanguard?room=suppliers&tab=${tab}`;
const tax = (tab) => `/vanguard?room=tax&tab=${tab}`;
const ready = "document.querySelector('.sheet-body tbody tr')";
const field = (s, fr, en, sel = "button.vsel") => ({ within: { sel: ".field", text: s.say(fr, en) }, sel });
const pick = async (s, trigger, option) => {
  await s.click(trigger, { wait: 300 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 300 });
};
const filter = (s, fr, en) => s.click({ sel: ".sheet-body .card button.btn.sm", text: s.say(fr, en) });

export const suppliers = [
  // 9.1 supplier records
  {
    id: "sup-records",
    view: "wide",
    go: sup("suppliers"),
    ready,
    marks: [{ within: ".cols > .grow", sel: ".card", n: 1 }, { sel: "aside.side .card", n: 2 }],
  },
  // 9.2 entering an invoice
  {
    id: "sup-new",
    view: "wide",
    go: sup("new"),
    ready: "document.querySelector('.sheet-body form')",
    act: async (s) => {
      await pick(s, field(s, "Fournisseur", "Supplier"), "Ely Salem");
      await s.type(field(s, "N° de facture du fournisseur", "Supplier invoice no.", "input"), "ES-15");
      await s.type(field(s, "Montant HT", "Amount excl. tax", "input.num"), "180000");
      await s.type(field(s, "Libellé", "Description", "input"), s.say("Mission d'appui · décembre", "Support engagement · December"));
      await s.dismiss();
    },
    marks: [
      { within: ".sheet-body form", sel: ".card", n: 1 },
      { within: ".sheet-body form", sel: "table", n: 2 },
      { sel: "button[type=submit]", n: 3 },
    ],
  },
  // 9.3 approving and rejecting
  {
    id: "sup-invoices",
    view: "wide",
    go: sup("invoices"),
    ready,
    act: async (s) => {
      await filter(s, "À approuver", "To approve");
      await s.click({ sel: ".sheet-body tbody tr", text: "CH-2026-91" });
    },
    marks: (s) => [{ sel: "tbody button", text: s.say("Approuver", "Approve"), n: 1 }, { sel: "tbody button", text: s.say("Rejeter", "Reject"), n: 2 }, { sel: "aside.side .card", n: 3 }],
  },
  {
    id: "sup-reject",
    go: sup("invoices"),
    ready,
    act: async (s) => {
      await filter(s, "À approuver", "To approve");
      await s.click({ sel: "tbody button", text: s.say("Rejeter", "Reject") });
      await s.wait("document.querySelector('form.modal.ask')");
      await s.type("form.modal.ask input.in", s.say("Montant différent du devis accepté", "Amount differs from the accepted quote"));
    },
    clip: { target: "form.modal.ask", pad: 24 },
  },
  // 9.4 paying, and what is left to pay
  {
    id: "sup-payments",
    view: "wide",
    go: sup("payments"),
    ready: "document.querySelector('aside.side')",
    act: async (s) => {
      await pick(s, { within: { within: "aside.side", sel: ".field", text: s.say("Facture comptabilisée", "Posted invoice") }, sel: "button.vsel" }, "ES-14");
      await s.type({ within: { within: "aside.side", sel: ".field", text: s.say("Référence du virement", "Transfer reference") }, sel: "input" }, "VIR ELY 2911");
      await s.dismiss();
    },
    marks: [{ sel: "aside.side .card" }],
  },
  {
    id: "sup-payables",
    view: "wide",
    go: sup("payables"),
    ready,
  },
];

export const taxes = [
  // 13.1 the summary
  { id: "tax-summary", view: "wide", go: tax("summary"), ready },
  // 13.2 withholdings and the return
  {
    id: "tax-withholding",
    view: "wide",
    go: tax("withholding"),
    ready,
    marks: [{ sel: "aside.side .card" }],
  },
  // 13.3 invoice notes
  { id: "tax-notes", view: "wide", go: tax("notes"), ready: "document.querySelector('.sheet-body textarea')" },
  // 13.4 tax codes and VAT rules
  { id: "tax-codes", view: "wide", go: tax("codes"), ready },
  { id: "tax-rules", view: "wide", go: tax("rules"), ready },
];
