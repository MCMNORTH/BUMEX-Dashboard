// Parts 1–3 · My day and My work, Tasks, Time (docs/user/<lang>/{day,tasks,time}/*.md), as the administrator (El Havedh
// Mohamed Saleh) on BUMEX Advisory: their tickets, the one they report in review, a comment that mentions them, a ticket
// made from an e-mail, the floor's board with its rules, their week of 23 November and the one returned before it, the
// team's weeks to review (office.mjs, work.mjs).

import { OFFICE } from "../office.mjs";
import { WORK } from "../work.mjs";

const T = OFFICE.tickets;
const W = WORK.tickets;
const ticket = (id) => `/vanguard?room=tasks&tab=ticket%3A${id}`;
const ticketReady = "document.querySelector('h1.tk-title') && !document.querySelector('[aria-busy=\"true\"]')";
const pick = async (s, trigger, option) => {
  await s.click(trigger, { wait: 350 });
  await s.click({ sel: ".vsel-opt", text: option }, { wait: 500 });
};
const section = (s, fr, en) => ({ sel: ".tk-sec", text: s.say(fr, en), smallest: true });
// the week of 23 November in "My timesheet" (it opens on the real current week; no address for a week)
const MONDAY = "2026-11-23";
const toWeek = async (s, monday) => {
  const now = new Date();
  const day = (now.getDay() + 6) % 7;
  const current = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - day));
  const weeks = Math.round((current - new Date(`${monday}T00:00:00Z`)) / (7 * 86400000));
  for (let i = 0; i < Math.abs(weeks); i += 1) await s.click({ label: weeks > 0 ? s.say("Semaine précédente", "Previous week") : s.say("Semaine suivante", "Next week") }, { wait: 900 });
};
// the right-click menu of a card or a row
const contextMenu = (s, target) =>
  s.tab.evaluate(`(() => { const e = window.__docs.find(${JSON.stringify(target)}); if (!e) return false; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect();
    e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 24, button: 2 })); return true; })()`);

export const day = [
  // 1.1 My day
  {
    id: "day-myday",
    view: "wide",
    go: "/vanguard?room=myday",
    ready: "document.querySelector('.grid4 .kpi')",
    marks: (s) => [{ sel: ".grid4", n: 1 }, { sel: ".card", text: s.say("À valider (vous", "To sign off (you"), smallest: true, n: 2 }],
  },
  // 1.2 My work
  {
    id: "day-mywork",
    view: "wide",
    go: "/vanguard?room=mywork",
    ready: "document.querySelector('.mw-figs') && document.querySelector('.wk-card')",
    marks: [{ sel: ".mw-figs", n: 1 }, { sel: ".mw-toolbar", n: 2 }, { sel: ".mw-boards", n: 3 }],
  },
  {
    id: "day-mywork-blocks",
    view: "wide",
    go: "/vanguard?room=mywork",
    ready: "document.querySelector('#mw-signoff') && document.querySelector('#mw-mentions')",
    clip: { target: ".mw-lower", pad: 8 },
  },
  {
    id: "day-mywork-list",
    view: "wide",
    go: "/vanguard?room=mywork&tab=list",
    ready: "document.querySelector('.wk-list table')",
    marks: [{ sel: ".wk-list table thead", n: 1 }],
  },
];

export const tasks = [
  // 2.1 creating tickets
  {
    id: "tasks-create",
    view: "wide",
    go: "/vanguard?room=tasks",
    ready: "document.querySelector('.wk-card')",
    act: async (s) => {
      await s.click({ sel: ".sheet-head .btn.primary", text: s.say("Créer", "Create") });
      await s.wait("document.querySelector('.wk-new')");
      await pick(s, { within: { within: ".wk-new", sel: ".field", text: "Mission" }, sel: "button.vsel" }, "Diagnostic financier");
      await s.type({ within: { within: ".wk-new", sel: ".field", text: s.say("Résumé", "Summary") }, sel: "input" }, s.say("Préparer la présentation au comité de direction", "Prepare the presentation to the management committee"));
      await pick(s, { within: { within: ".wk-new", sel: ".field", text: s.say("Assigné", "Assignee") }, sel: "button.vsel" }, "Coumba Sy");
      await s.click({ within: ".wk-new", sel: ".wk-chip", text: "4 h" });
    },
    marks: [{ sel: ".wk-new", n: 1 }],
  },
  // 2.2 the board
  {
    id: "tasks-board",
    view: "wide",
    go: "/vanguard?room=tasks",
    ready: "document.querySelector('.wk-card')",
    marks: [{ sel: ".wk-col-h", n: 1 }, { sel: ".wk-card", text: "Revoir le modèle", n: 2 }, { within: ".wk-board-tools", sel: "button", n: 3 }],
  },
  {
    id: "tasks-reason",
    go: ticket(W.bfr),
    ready: ticketReady,
    act: async (s) => {
      await pick(s, { within: ".tk-status", sel: "button.vsel" }, "À faire");
      await s.wait("document.querySelector('.tk-reason, .stage-reason, .wk-reason')");
    },
    clip: { union: [".tk-status", ".tk-reason, .stage-reason"], pad: 12 },
  },
  {
    id: "tasks-estimate",
    go: ticket(W.board),
    ready: ticketReady,
    act: async (s) => {
      await pick(s, { within: ".tk-status", sel: "button.vsel" }, "En revue");
      await s.wait("document.querySelector('.est-ask')");
    },
    clip: { union: [".tk-status", ".est-ask"], pad: 12 },
  },
  // 2.3 the list
  {
    id: "tasks-list",
    view: "wide",
    go: "/vanguard?room=tasks&tab=list",
    ready: "document.querySelector('.wk-list table')",
    marks: [{ sel: ".wk-toolbar", n: 1 }, { sel: ".wk-list table thead", n: 2 }],
  },
  {
    id: "tasks-filter",
    view: "wide",
    go: "/vanguard?room=tasks&tab=list",
    ready: "document.querySelector('.wk-list table')",
    act: async (s) => {
      await s.click({ within: ".wk-toolbar", sel: "button", text: s.say("Filtrer", "Filter") });
      await s.wait("document.querySelector('.wk-pop')");
    },
    clip: { union: [".wk-toolbar", ".wk-pop"], pad: 10 },
  },
  // 2.4 the ticket page
  {
    id: "tasks-ticket",
    view: "wide",
    go: ticket(T.t1),
    ready: ticketReady,
    marks: (s) => [{ sel: "h1.tk-title", n: 1 }, { sel: ".tk-top-actions button", text: s.say("Ajouter", "Add"), n: 2 }, { sel: ".tk-status", n: 3 }, { sel: ".tk-details", n: 4 }],
  },
  {
    id: "tasks-subtasks",
    view: "wide",
    go: ticket(T.t1),
    ready: ticketReady,
    clip: (s) => ({ union: [section(s, "Sous-tâches", "Sub-tasks"), section(s, "Tickets associés", "Linked tickets")], pad: 8 }),
  },
  // 2.5 comments and mentions, a ticket made from an e-mail
  {
    id: "tasks-comments",
    view: "wide",
    go: ticket(T.t1),
    ready: ticketReady,
    act: async (s) => {
      await s.click(".tk-composer .tk-empty");
      await s.wait("document.querySelector('.tk-compose textarea')");
      await s.type(".tk-compose textarea", s.say("C'est validé pour les loyers. @Cou", "Approved for the leases. @Cou"));
      await s.sleep(500);
    },
    clip: (s) => ({ target: section(s, "Activité", "Activity"), pad: 8 }),
  },
  {
    id: "tasks-email",
    go: ticket(W.mail),
    ready: ticketReady,
    act: (s) => s.click({ within: section(s, "E-mail d", "Source e-mail"), sel: "summary" }),
    clip: (s) => ({ target: section(s, "E-mail d", "Source e-mail"), pad: 8 }),
  },
  // 2.6 the right-click menu
  {
    id: "tasks-menu",
    view: "wide",
    go: "/vanguard?room=tasks",
    ready: "document.querySelector('.wk-card')",
    act: async (s) => {
      await contextMenu(s, { sel: ".wk-card", text: "Revoir le modèle" });
      await s.wait("document.querySelector('.menu.tk-ctx')");
    },
    clip: { union: [{ sel: ".wk-card", text: "Revoir le modèle" }, ".menu.tk-ctx"], pad: 12 },
  },
  // 2.7 statuses and rules
  {
    id: "tasks-rules",
    view: "wide",
    go: "/vanguard?room=tasks&tab=rules",
    ready: "document.querySelector('.wf-floor') || document.querySelector('.wf-setting')",
    marks: (s) => [{ sel: ".card.wf-start", n: 1 }, { sel: ".card.flush table", n: 2 }, { sel: ".card", text: s.say("Déplacements", "Moves"), smallest: true, n: 3 }],
  },
];

export const time = [
  // 3.1 logging time
  {
    id: "time-sheet",
    view: "wide",
    go: "/vanguard?room=time",
    ready: "document.querySelector('.ts-strip')",
    act: (s) => toWeek(s, MONDAY),
    marks: [{ sel: ".ts-strip", n: 1 }, { sel: ".ts-recent", n: 2 }, { sel: ".ql-panel", n: 3 }],
  },
  {
    id: "time-quick",
    view: "wide",
    go: "/vanguard?room=time",
    ready: "document.querySelector('.ql-panel')",
    act: async (s) => {
      await toWeek(s, MONDAY);
      await s.type({ within: ".ql-panel", label: s.say("Durée", "Duration") }, "1h30");
      await pick(s, { within: ".ql-panel", sel: "button.vsel" }, "Réunions client");
    },
    clip: { target: ".ql-panel", pad: 8 },
  },
  {
    id: "time-grid",
    view: "wide",
    go: "/vanguard?room=time",
    ready: "document.querySelector('.ts-grid')",
    act: (s) => toWeek(s, MONDAY),
    clip: { target: ".ts-grid", pad: 8 },
  },
  // 3.2 sending the week, a week returned
  {
    id: "time-send",
    view: "wide",
    go: "/vanguard?room=time",
    ready: "document.querySelector('.ts-strip')",
    act: async (s) => {
      await toWeek(s, MONDAY);
      await s.click({ sel: "button.btn.primary", text: s.say("Envoyer la semaine", "Send the week") });
      await s.wait("document.querySelector('.ts-modal')");
    },
    clip: { target: ".ts-modal", pad: 16 },
  },
  {
    id: "time-returned",
    view: "wide",
    go: "/vanguard?room=time",
    ready: "document.querySelector('.ts-strip')",
    act: async (s) => {
      await toWeek(s, "2026-11-16");
      await s.wait("document.querySelector('.banner.warn')");
      await s.click(".ts-events-fold summary");
    },
    marks: (s) => [{ sel: ".banner.warn", n: 1 }, { sel: "button.btn.primary", text: s.say("Renvoyer la semaine", "Resubmit the week"), n: 2 }, { sel: ".ts-events-fold", n: 3 }],
  },
  // 3.3 reviewing the team's weeks
  {
    id: "time-review",
    view: "wide",
    go: "/vanguard?room=time&tab=team",
    ready: "document.querySelector('.ts-team')",
    act: async (s) => {
      await s.type(".ts-goto input", MONDAY);
      await s.click({ sel: ".ts-goto button, .ts-weekbar button", text: s.say("Afficher", "Show") }, { wait: 1500 });
      await s.click(".ts-team thead input[type=checkbox]"); // the weeks sent, all ticked: "Approve the selection" shows
    },
    marks: (s) => [{ sel: ".ts-filters", n: 1 }, { sel: "button", text: s.say("Valider la sélection", "Approve the selection"), n: 2 }, { sel: ".ts-team", n: 3 }],
  },
  {
    id: "time-return",
    view: "wide",
    go: "/vanguard?room=time&tab=team",
    ready: "document.querySelector('.ts-team')",
    act: async (s) => {
      await s.type(".ts-goto input", MONDAY);
      await s.click({ sel: ".ts-goto button, .ts-weekbar button", text: s.say("Afficher", "Show") }, { wait: 1500 });
      await s.click({ within: { sel: ".ts-team tr", text: "Yacoub" }, sel: "button", text: s.say("Retourner", "Return") });
      await s.wait("document.querySelector('.ts-modal')");
      await s.type(".ts-modal textarea, .ts-modal input", s.say("Le mardi 24 est sur la mauvaise mission : à corriger.", "Tuesday 24 is on the wrong engagement: please correct it."));
    },
    clip: { target: ".ts-modal", pad: 16 },
  },
  // 3.4 the calendar of the weeks
  {
    id: "time-calendar",
    view: "wide",
    go: "/vanguard?room=time&tab=calendar",
    ready: "document.querySelector('.ts-cal')",
    marks: [{ sel: ".ts-cal-legend", n: 1 }, { sel: ".ts-cal-late", n: 2 }],
  },
];
