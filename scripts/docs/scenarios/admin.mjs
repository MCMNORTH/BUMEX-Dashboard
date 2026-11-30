// Parts 15 and 16 · Reports and holding, Settings and administration (docs/user/<lang>/{reports,settings}/*.md), as the
// administrator (El Havedh Mohamed Saleh): the floor's management cards, an activity report, BUMEX One's finance
// archive, the holding's consolidated figures and intercompany invoice, the settings tabs, the Outlook mailbox and its
// e-mails, a person's access (admin.mjs seeds the archive, the mailbox, the holding's books and an invitation).
// « Créer le ticket » is never pressed: it asks Claude.

const room = (r, tab) => `/vanguard?room=${r}${tab ? `&tab=${tab}` : ""}`;
const card = (s, fr, en) => ({ sel: ".card", text: s.say(fr, en), smallest: true });
// a choice in one of the app's dropdowns (ui/Select.tsx), as a person picks it
const pick = async (s, label, option) => {
  await s.click({ within: { sel: ".field", text: label }, sel: "button.vsel" }, { wait: 300 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 300 });
};

export const reports = [
  // 15.1 the management cards
  {
    id: "reports-cards",
    view: "wide",
    go: room("reports", "finance"),
    ready: "document.querySelector('.sheet-body .grid3 .card')",
  },
  // 15.2 an activity report: the team's week
  {
    id: "reports-activity",
    view: "wide",
    go: room("reports", "activity"),
    ready: "document.querySelector('.sheet-body button.vsel')",
    act: async (s) => {
      await pick(s, s.say("Modèle", "Template"), s.say("Rapport d’équipe hebdomadaire", "Weekly team report"));
      await s.sleep(400);
      await s.click({ sel: ".sheet-body .btn.primary", text: s.say("Générer", "Generate") });
      await s.wait("document.querySelectorAll('.sheet-body > .card, .sheet-body .card').length >= 2 && !!document.querySelector('.sheet-body .caps')", 20_000);
    },
  },
  // 15.3 BUMEX One's finance archive
  {
    id: "reports-archive",
    view: "wide",
    go: room("reports", "archive"),
    ready: "document.querySelector('.sheet-body table tbody tr')",
  },
  // 15.4 the holding: the dashboard, then the intercompany invoices
  {
    id: "reports-holding",
    view: "wide",
    go: room("penthouse"),
    ready: "document.querySelector('.kpi')",
    marks: [{ sel: ".grid4", n: 1 }, { sel: ".card.flush", n: 2 }],
  },
  {
    id: "reports-ic",
    view: "wide",
    go: room("penthouse"),
    ready: "document.querySelector('.kpi')",
    act: async (s) => {
      await s.click({ sel: "button", text: s.say("Intercos", "Intercompany") });
      await s.wait("document.querySelector('.card.flush table tbody tr')");
    },
  },
];

export const settings = [
  // 16.1 general
  {
    id: "settings-general",
    view: "wide",
    go: room("settings", "general"),
    ready: "document.querySelector('.grid2 .card')",
    marks: (s) => [{ ...card(s, "Session", "Session"), n: 1 }, { ...card(s, "Paramétrage métier", "Business settings"), n: 2 }],
  },
  // 16.2 my account
  {
    id: "settings-account",
    view: "wide",
    go: room("settings", "account"),
    ready: "document.querySelector('.cols .side .card')",
    marks: (s) => [
      { ...card(s, "Profil", "Profile"), n: 1 },
      { ...card(s, "Préférences", "Preferences"), n: 2 },
      { ...card(s, "Sécurité", "Security"), n: 3 },
    ],
  },
  // 16.3 the Outlook mailbox and the e-mails read
  {
    id: "settings-mail",
    view: "wide",
    go: room("settings", "account"),
    ready: "[...document.querySelectorAll('.card h2')].some((h) => h.innerText.includes('E-mails'))",
    act: (s) => s.tab.evaluate("[...document.querySelectorAll('.card h2')].find((h) => h.innerText.includes('E-mails')).closest('.card').scrollIntoView({ block: 'start' }), true"),
    marks: (s) => [{ sel: ".kv", within: card(s, "E-mails → tickets", "E-mails → tickets"), n: 1 }, { sel: "table", within: card(s, "E-mails → tickets", "E-mails → tickets"), n: 2 }],
    clip: { target: { sel: ".card", text: "E-mails → tickets", smallest: true }, pad: 16 },
  },
  // 16.4 a person's access
  {
    id: "settings-permissions",
    view: "wide",
    go: room("settings", "access"),
    ready: "document.querySelector('.card.flush button b')",
    act: async (s) => {
      await s.click({ sel: ".card.flush button", text: "Mariem Sow" });
      await s.wait("[...document.querySelectorAll('.card b')].some((b) => b.innerText === 'Mariem Sow')");
    },
    marks: (s) => [{ sel: ".card.flush", text: s.say("Inviter", "Invite"), n: 1 }, { sel: ".card", text: s.say("Entité de rattachement", "Home entity"), smallest: true, n: 2 }],
  },
  // 16.5 the history
  {
    id: "settings-history",
    view: "wide",
    go: room("settings", "history"),
    ready: "document.querySelector('.sheet-body table tbody tr')",
  },
];
