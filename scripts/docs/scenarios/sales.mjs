// Part 6 · Sales and invoicing (docs/user/<lang>/sales/*.md), as the administrator (El Havedh Mohamed Saleh) (an administrator) on BUMEX Advisory.
// The invoices are the office's (office.mjs): the WHT one (Atlas, 15 October, partly paid) is the one whose row has the
// "WHT 7 %" chip; the draft is the only row with an Edit button.

const tab = (s, fr, en) => ({ sel: ".tabs [role=tab]", text: s.say(fr, en) });
const field = (s, fr, en, sel = "button.vsel") => ({ within: { sel: ".field", text: s.say(fr, en) }, sel });
const rowButton = (s, rowText, fr, en) => ({ within: { sel: "tbody tr", text: rowText }, sel: "button", text: s.say(fr, en) });
const pick = async (s, trigger, option) => {
  await s.click(trigger, { wait: 300 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 300 });
};

// a new invoice to Atlas: a line with the 7 % WHT, a line without
async function fillInvoice(s) {
  await pick(s, field(s, "Client", "Customer"), "Atlas Énergie SA");
  await s.type({ label: s.say("Désignation 1", "Description 1") }, s.say("Diagnostic financier — troisième échéance", "Financial diagnosis — third instalment"));
  await s.type({ label: s.say("Quantité 1", "Quantity 1") }, "1");
  await s.type({ label: s.say("Prix 1", "Price 1") }, "540000");
  await pick(s, { label: s.say("Catégorie 1", "Category 1") }, s.say("Conseil", "Advisory"));
  await pick(s, { label: "WHT 1" }, "7 %");
  await s.click({ sel: "button", text: s.say("+ ligne", "+ line") });
  await s.type({ label: s.say("Désignation 2", "Description 2") }, s.say("Frais de mission", "Engagement expenses"));
  await s.type({ label: s.say("Quantité 2", "Quantity 2") }, "1");
  await s.type({ label: s.say("Prix 2", "Price 2") }, "30000");
  await pick(s, { label: s.say("Catégorie 2", "Category 2") }, s.say("Conseil", "Advisory"));
  await pick(s, { label: "WHT 2" }, s.say("Non applicable", "Not applicable"));
  await s.sleep(400);
}

export const sales = [
  // 6.1 creating an invoice
  {
    id: "sales-new-form",
    view: "wide",
    go: "/vanguard?room=clients&tab=new",
    ready: "document.querySelector('form.grow .grid4')",
    act: fillInvoice,
    marks: [{ sel: "form.grow .grid4", n: 1 }, { sel: "form.grow table tbody", n: 2 }, { sel: "form.grow table tfoot", n: 3 }, { sel: "form.grow .actions", n: 4 }],
  },
  {
    id: "sales-new-currency",
    go: "/vanguard?room=clients&tab=new",
    ready: "document.querySelector('form.grow .grid4')",
    act: async (s) => {
      await pick(s, field(s, "Client", "Customer"), "Atlas Énergie SA");
      await pick(s, field(s, "Devise", "Currency"), "USD");
    },
    marks: (s) => [{ label: s.say("Taux de conversion", "Exchange rate") }],
    clip: { target: "form.grow .grid4", pad: 16 },
  },
  {
    id: "sales-new-help",
    go: "/vanguard?room=clients&tab=new",
    ready: "document.querySelector('form.grow .grid4')",
    act: async (s) => {
      await s.click({ label: s.say("Afficher l'aide", "Show help") });
      await s.wait("document.querySelector('.cols > aside.side')");
    },
    clip: { target: ".cols > aside.side", pad: 8, extendDown: 0 },
  },
  // 6.2 the lifecycle and the list
  {
    id: "sales-list",
    view: "wide",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('tbody tr')",
    marks: (s) => [
      { sel: ".sheet-body .btn.sm.on", n: 1 },
      { sel: "th", text: s.say("Comptabilité", "Accounting"), n: 2 },
      { sel: "th", text: s.say("Paiement", "Payment"), n: 3 },
      { within: { sel: "tbody tr", text: s.say("Modifier", "Edit") }, sel: "td:last-child", n: 4 },
    ],
  },
  {
    id: "sales-edit-draft",
    view: "wide",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('tbody tr')",
    act: async (s) => {
      await s.click({ within: { sel: "tbody tr", text: s.say("Modifier", "Edit") }, sel: "button", text: s.say("Modifier", "Edit") });
      await s.wait("document.querySelector('form.grow .grid4')");
    },
    marks: (s) => [tab(s, "Modifier le brouillon", "Edit draft")],
    clip: { union: [".sheet-head", "form.grow .grid4"], pad: 4 },
  },
  // 6.3 preview, print, the public link
  {
    id: "sales-preview",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('tbody tr')",
    act: async (s) => {
      await s.click(rowButton(s, "WHT 7", "Aperçu", "Preview"));
      await s.wait("document.querySelector('.sheet-back .ivx')");
      await s.wait("[...document.querySelectorAll('.sheet-back button')].some((b) => /Copier le lien|Copy link/.test(b.innerText))");
      await s.sleep(600);
    },
    marks: (s) => [{ sel: ".sheet-back .pill-list", n: 1 }, { sel: ".sheet-back button", text: s.say("Copier le lien", "Copy link"), n: 2 }, { sel: ".sheet-back button", text: s.say("Imprimer", "Print"), n: 3 }],
  },
  {
    id: "sales-public-page",
    bare: true,
    go: async (s) => {
      // the invoice with a WHT (its sheet shows the WHT column and total)
      const row = (await s.db.query("select i.public_token::text as t from erp.sales_invoice i join erp.entity e on e.id = i.entity_id where e.code = 'bumex_advisory' and i.withholding_amount > 0 order by i.invoice_date limit 1")).rows[0];
      return `/i/${row.t}?lang=${s.lang}`;
    },
    ready: "document.querySelector('.ivx')",
  },
  // 6.4 credit notes
  {
    id: "sales-credit-dialog",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('tbody tr')",
    act: async (s) => {
      await s.click(rowButton(s, "WHT 7", "Avoir", "Credit note"));
      await s.wait("document.querySelector('.ts-modal')");
      // a partial credit note: a trade discount on the invoice's lines
      await s.type({ within: { within: ".ts-modal", sel: ".field", text: s.say("Montant HT", "Amount excl. tax") }, sel: "input" }, "50000");
      await s.type({ within: { within: ".ts-modal", sel: ".field", text: s.say("Motif", "reason") }, sel: "input" }, s.say("Remise commerciale accordée", "Trade discount granted"));
    },
    clip: { target: ".ts-modal", pad: 16 },
  },
  {
    id: "sales-credit-list",
    view: "wide",
    go: "/vanguard?room=clients&tab=credits",
    ready: "document.querySelector('.sheet-body tbody tr')",
  },
  {
    id: "sales-credit-settled",
    view: "wide",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('tbody tr')",
    act: (s) => s.click({ sel: ".sheet-body .btn.sm", text: s.say("Payées", "Paid") }),
    marks: (s) => [{ sel: ".chip", text: s.say("Soldée par avoir", "Settled by credit note") }],
    clip: { target: ".sheet-body .card", pad: 4 },
  },
  // 6.5 the invoice layout
  {
    id: "sales-layout",
    go: "/vanguard?room=clients&tab=letterhead",
    ready: "document.querySelector('.ivx')",
  },
  // 6.6 customer records
  {
    id: "sales-customers",
    view: "wide",
    go: "/vanguard?room=clients&tab=customers",
    ready: "document.querySelector('tbody tr')",
    marks: (s) => [{ sel: ".cols > .side .card", n: 2 }, { sel: "th", text: s.say("Code auxiliaire", "Sub-ledger code"), n: 1 }],
  },
  {
    id: "sales-customer-edit",
    go: "/vanguard?room=clients&tab=customers",
    ready: "document.querySelector('tbody tr')",
    act: (s) => s.click(rowButton(s, "Atlas Énergie", "Modifier", "Edit")),
    clip: { target: ".cols > .side", pad: 8 },
  },
  // 6.7 aging and reminders
  {
    id: "sales-aging",
    view: "wide",
    go: "/vanguard?room=clients&tab=aging",
    ready: "document.querySelector('tbody tr')",
  },
  {
    id: "sales-dunning",
    view: "wide",
    go: "/vanguard?room=clients&tab=dunning",
    ready: "document.querySelector('tbody tr')",
    marks: (s) => [{ sel: "tbody button", text: s.say("Envoyer par e-mail", "Send by email"), n: 1 }, { sel: "tbody button", text: s.say("Noter comme envoyée", "Record as sent"), n: 2 }],
  },
  // 6.8 withholding suffered
  {
    id: "sales-wht",
    view: "wide",
    go: "/vanguard?room=clients&tab=withholding",
    ready: "document.querySelector('tbody tr')",
    marks: (s) => [{ sel: "button", text: s.say("Exporter", "Export") }],
  },
];
