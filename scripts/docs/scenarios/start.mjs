// Part 0 · Getting started (docs/user/<lang>/start/*.md): the screens of the articles 0.1 to 0.9, as the administrator (El Havedh Mohamed Saleh)
// (an administrator) on BUMEX Advisory unless said otherwise. A shot: id (its file), who, go (the address), ready (an
// expression to wait for), act (what to do first), marks (what to outline: stage.mjs), clip (what to keep), view
// ('phone' for a phone's screen).

const block = (s, fr, en) => ({ sel: ".ov-block", text: s.say(fr, en) });
const railItem = (s, fr, en) => ({ sel: ".rail .sb-item", text: s.say(fr, en) });

export const start = [
  // 0.1 the screen
  {
    id: "start-screen-tour",
    go: "/vanguard?room=overview",
    ready: "document.querySelector('.ov-figs')",
    marks: (s) => [
      { sel: ".h-menu", n: 1 },
      { sel: ".sb-entity", n: 2, badge: "right" },
      { sel: ".header .search", n: 3 },
      { label: s.say("Exercice", "Fiscal year"), n: 4 },
      { label: s.say("Langue", "Language"), n: 5 },
      { sel: ".h-theme", n: 6 },
      { sel: ".bumex-tools button[aria-label='Notifications']", n: 7 },
      { sel: ".bumex-tools > :last-child", n: 8 },
      { sel: ".pg-refresh", n: 9 },
      { ...railItem(s, "Documentation", "Documentation"), n: 10, badge: "right" },
    ],
  },
  {
    id: "start-screen-docs",
    go: "/vanguard?room=docs&tab=doc%3Astart%2Falerts",
    ready: "document.querySelector('.doc-shot img')?.complete",
    marks: [{ sel: ".doc-search", n: 1 }, { sel: ".doc-nav .doc-part", n: 2, badge: "right" }, { sel: ".doc-head .btn", n: 3 }],
  },
  {
    id: "start-screen-floors",
    go: "/vanguard?room=overview",
    act: (s) => s.click(".sb-entity"),
    marks: [".flyout"],
    clip: { union: [".rail", ".flyout"], pad: 8 },
  },
  // 0.2 search
  {
    id: "start-search-results",
    go: "/vanguard?room=overview",
    act: async (s) => {
      await s.type("#search", "Atlas");
      await s.wait("document.querySelectorAll('.search-results button').length >= 2");
      await s.sleep(500); // BUMEX One's records come a moment later
    },
    marks: ["#search"],
    clip: { union: [".header .search", ".search-results"], pad: 16, extendRight: 120 },
  },
  // 0.3 notifications
  {
    id: "start-notifications-bell",
    go: "/vanguard?room=overview",
    act: async (s) => {
      await s.press(".bumex-tools button[aria-label='Notifications']");
      await s.wait("document.querySelector('[role=\"menu\"]')");
      await s.sleep(800);
    },
    clip: { union: [".bumex-tools button[aria-label='Notifications']", "[role='menu']"], pad: 12 },
  },
  {
    id: "start-notifications-inbox",
    go: "/vanguard?room=inbox",
    ready: "document.querySelector('.ib-row')",
    marks: [".sheet-body > .actions"],
  },
  // 0.4 the overview
  {
    id: "start-overview-page",
    go: "/vanguard?room=overview",
    ready: "document.querySelector('.ov-team')",
    marks: [{ sel: ".ov-figs", n: 1 }, { sel: ".ov-teamwrap", n: 2 }],
  },
  {
    id: "start-overview-blocks",
    go: "/vanguard?room=overview",
    ready: "document.querySelector('.ov-grid')",
    act: async (s) => {
      await s.tab.evaluate("document.querySelector('.ov-grid').scrollIntoView({ block: 'start' }), true");
      await s.sleep(400);
    },
    clip: { target: ".ov-grid", pad: 8 },
  },
  {
    id: "start-overview-person",
    go: "/vanguard?room=overview",
    ready: "document.querySelector('.ov-team')",
    act: async (s) => {
      await s.click({ sel: ".ov-team tr", text: "Coumba Sy" });
      await s.wait("!document.querySelector('.ov-team')");
      await s.sleep(800);
    },
  },
  // 0.5 alerts and figures
  {
    id: "start-alerts-blocks",
    go: "/vanguard?room=overview",
    ready: "document.querySelector('.ov-money')",
    act: async (s) => {
      await s.tab.evaluate(`[...document.querySelectorAll('.ov-block')].find((b) => /Alertes|Alerts/.test(b.innerText))?.scrollIntoView({ block: 'start' }), true`);
      await s.sleep(400);
    },
    clip: (s) => ({ union: [block(s, "Alertes", "Alerts"), block(s, "Finances", "Finance")], pad: 8 }),
  },
  {
    id: "start-alerts-lamps",
    go: "/vanguard?room=overview",
    act: (s) => s.click(".sb-entity"),
    marks: [".flyout .cur .sigs"],
    clip: { target: ".flyout", pad: 8 },
  },
  // 0.6 phone and tablet
  {
    id: "start-phone-myday",
    view: "phone",
    go: "/vanguard",
    ready: "document.querySelector('.pnav')",
    marks: [".pnav"],
  },
  {
    id: "start-phone-more",
    view: "phone",
    go: "/vanguard",
    ready: "document.querySelector('.pnav')",
    act: async (s) => {
      await s.click(".pnav button:last-child");
      await s.wait("document.querySelector('.pm-sheet')");
      await s.sleep(500);
    },
  },
  // 0.7 roles and modules: a shareholder who sees the reports only, then the permissions page
  {
    id: "start-access-rail",
    who: "sidi.associe",
    go: "/vanguard?room=reports",
    marks: (s) => [railItem(s, "Comptabilité", "Accounting")],
    clip: { target: ".rail", pad: 4, extendRight: 260 },
  },
  {
    id: "start-access-permissions",
    go: "/vanguard?room=settings&tab=access",
    ready: "document.body.innerText.includes('Coumba Sy')",
    act: async (s) => {
      await s.click({ sel: ".card.flush button", text: "Coumba Sy" });
      await s.sleep(900);
    },
  },
  // 0.8 deleting
  {
    id: "start-deleting-dialog",
    go: "/vanguard?room=clients&tab=invoices",
    ready: "document.querySelector('table')",
    act: async (s) => {
      await s.click({ sel: "tr", text: "Atlas" }, { wait: 300 }).catch(() => undefined);
      await s.click({ sel: "button.danger", text: s.say("Supprimer", "Delete") });
      await s.wait("document.querySelector('.modal[role=\"dialog\"]')");
      await s.type(".modal textarea", s.say("Facture saisie en double", "Invoice entered twice"));
    },
    clip: { target: ".modal", pad: 24 },
  },
  {
    id: "start-deleting-requests",
    go: "/vanguard?room=settings&tab=deletions",
    ready: "document.querySelector('.sheet-body table')",
    marks: (s) => [{ sel: "button", text: s.say("Approuver", "Approve") }, { sel: "button", text: s.say("Rejeter", "Reject") }],
  },
  // 0.9 the test floor
  {
    id: "start-test-floor-list",
    go: "/vanguard?room=overview",
    act: (s) => s.click(".sb-entity"),
    marks: [{ sel: ".flyout button", text: "BUMEX Testing" }],
    clip: { union: [".rail", ".flyout"], pad: 8 },
  },
  {
    id: "start-test-floor-banner",
    go: "/vanguard?room=overview",
    act: async (s) => {
      await s.click(".sb-entity");
      await s.click({ sel: ".flyout button", text: "BUMEX Testing" });
      await s.wait("document.querySelector('.test-banner')", 30_000);
      await s.sleep(1200);
    },
    marks: [".test-banner"],
  },
];
