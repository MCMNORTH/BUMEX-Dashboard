// Parts 4, 5 and 14 · Missions, Clients and contracts, Archives and documents (docs/user/<lang>/{missions,clients,
// archives}/*.md), as the administrator (El Havedh Mohamed Saleh) on BUMEX Advisory: missions in every state, their
// assignments, milestones and files on the rack, the clients' relations, contracts, notes and documents (office.mjs,
// work.mjs, relations.mjs).

import { OFFICE } from "../office.mjs";
import { RELATIONS } from "../relations.mjs";

const M = OFFICE.missions;
const C = OFFICE.clients;
const K = RELATIONS.contracts;
const room = (r, tab) => `/vanguard?room=${r}${tab ? `&tab=${tab}` : ""}`;
const detail = (r, kind, id) => room(r, `${kind}%3A${id}`);
const card = (s, fr, en) => ({ sel: ".card", text: s.say(fr, en), smallest: true });

export const missions = [
  // 4.1 the list and a new mission
  {
    id: "missions-list",
    view: "wide",
    go: room("missions"),
    ready: "document.querySelector('.ms-cards, .ms-table')",
    marks: [{ sel: ".ms .ov-figs", n: 1 }, { sel: ".ms-toolbar", n: 2 }, { sel: ".ms-cards", n: 3 }],
  },
  {
    id: "missions-new",
    view: "wide",
    go: room("missions"),
    ready: "document.querySelector('.ms-toolbar-r')",
    act: async (s) => {
      await s.click({ sel: ".ms-toolbar-r .btn.primary", text: s.say("Nouvelle mission", "New mission") });
      await s.wait("document.querySelector('.ts-modal')");
      await s.type(".ts-modal input.ms-form-name", s.say("Audit des subventions 2026", "Grants audit 2026"));
    },
    clip: { target: ".ts-modal", pad: 16 },
  },
  // 4.2 a mission's page
  {
    id: "missions-page",
    view: "wide",
    go: detail("missions", "mission", M.diag),
    ready: "document.querySelector('.mp-tabs') && !document.querySelector('.mp-loading')",
    marks: [{ sel: ".tk-top-actions", n: 1 }, { sel: ".mp-tabs", n: 2 }, { sel: ".mp-split, .mp-split-bar", n: 3 }, { sel: ".tk-details", n: 4 }],
  },
  // 4.3 to 4.6
  {
    id: "missions-week",
    view: "wide",
    go: room("missions", "week"),
    ready: "document.querySelector('.wk-week')",
    marks: (s) => [{ label: s.say("Semaine précédente", "Previous week"), n: 1 }, { sel: ".wk-week", n: 2 }, { sel: ".card", text: s.say("Heures assignées", "Assigned hours"), smallest: true, n: 3 }],
  },
  {
    id: "missions-calendar",
    view: "wide",
    go: room("missions", "calendar"),
    ready: "document.querySelector('.cal-grid')",
    marks: [{ sel: ".cal-legend", n: 1 }, { sel: ".cal-month", n: 2 }, { sel: ".cal-side", n: 3 }],
  },
  {
    id: "missions-milestones",
    view: "wide",
    go: room("missions", "milestones"),
    ready: "document.querySelector('.rm-chart')",
    marks: [{ sel: ".rm-chart", n: 1 }, { sel: ".rm-group", n: 2 }],
  },
  {
    id: "missions-planning",
    view: "wide",
    go: room("missions", "planning"),
    ready: "document.querySelector('.gantt')",
    marks: (s) => [{ sel: ".card", text: s.say("À partir du", "From"), smallest: true, n: 1 }, { sel: ".gantt", n: 2 }, { sel: ".card", text: s.say("Chevauchements", "Overlaps"), smallest: true, n: 3 }, { sel: ".card", text: s.say("Nouvelle affectation", "New assignment"), smallest: true, n: 4 }],
  },
  {
    id: "missions-availability",
    view: "wide",
    go: room("missions", "availability"),
    ready: "document.querySelector('.sheet-body table')",
  },
  // 4.7 billing and archiving
  {
    id: "missions-billing",
    view: "wide",
    go: room("missions", "billing"),
    ready: "document.querySelector('.sheet-body table')",
    marks: (s) => [{ sel: ".card", text: "WIP", smallest: true, n: 1 }, { sel: ".card", text: s.say("Dossiers terminés", "Finished files"), smallest: true, n: 2 }],
  },
  {
    id: "missions-archive",
    view: "wide",
    go: room("missions", "billing"),
    ready: "document.querySelector('.sheet-body table')",
    act: async (s) => {
      await s.click({ sel: ".sheet-body .btn.sm.primary", text: s.say("Archiver sur le rayonnage", "Archive on the rack") });
      await s.wait("document.querySelector('.ts-modal')");
      await s.type({ within: { within: ".ts-modal", sel: ".field", text: "Notes" }, sel: "input, textarea" }, s.say("Rapport final, questionnaires et sources de marché", "Final report, questionnaires and market sources"));
    },
    clip: { target: ".ts-modal", pad: 16 },
  },
];

export const clients = [
  // 5.1 relations
  {
    id: "clients-relations",
    view: "wide",
    go: room("clients", "customers"),
    ready: "document.querySelector('.cl-head')",
    act: (s) => s.tab.evaluate("document.querySelector('.cl-head').scrollIntoView({ block: 'start' }), true"),
    marks: (s) => [
      { within: ".cl-head", sel: "input", n: 1 },
      { sel: ".btn", text: s.say("Sans compte ici", "No account here"), n: 2 },
      { sel: "tr", text: "Atlas Énergie", smallest: true, n: 3 },
      { sel: "button", text: s.say("Ouvrir un compte client", "Open a customer account"), n: 4 },
    ],
  },
  {
    id: "clients-new",
    view: "wide",
    go: room("clients", "customers"),
    ready: "document.querySelector('.cl-head')",
    act: async (s) => {
      await s.click({ within: ".cl-head", sel: ".btn.primary", text: s.say("Nouvelle relation client", "New client relationship") });
      await s.wait("[...document.querySelectorAll('.card h2')].some((h) => /Nouvelle relation client|New client relationship/.test(h.innerText))");
      await s.type({ within: { sel: ".field", text: s.say("Nom", "Name") }, sel: "input" }, "Hôtel Al Waha");
    },
    clip: (s) => ({ target: card(s, "Nouvelle relation client", "New client relationship"), pad: 8 }),
  },
  // 5.2 a client's page
  {
    id: "clients-page",
    view: "wide",
    go: detail("clients", "client", C.atlas),
    ready: "document.querySelector('.tabs') && document.body.innerText.includes('Atlas')",
    marks: (s) => [
      { sel: ".card", text: s.say("Modifier", "Edit"), smallest: true, n: 1 },
      { sel: ".tabs", n: 2 },
      { sel: ".kv", n: 3 },
      { sel: ".card", text: s.say("Comptes clients", "Customer accounts"), smallest: true, n: 4 },
    ],
  },
  // 5.3 contracts
  {
    id: "clients-contracts",
    view: "wide",
    go: room("clients", "contracts"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    marks: (s) => [{ sel: ".banner", text: s.say("À renouveler", "To renew"), n: 1 }, { label: s.say("Rechercher un contrat", "Search for a contract"), n: 2 }, { sel: ".sheet-body table", n: 3 }],
  },
  {
    id: "clients-contract-form",
    view: "wide",
    go: room("clients", "contracts"),
    ready: "document.querySelector('.sheet-body tbody tr')",
    act: async (s) => {
      await s.click({ sel: ".btn.primary", text: s.say("Nouveau contrat", "New contract") });
      await s.wait("[...document.querySelectorAll('.card h2')].some((h) => /Nouveau contrat|New contract/.test(h.innerText))");
      await s.type({ within: { sel: ".field", text: s.say("Titre", "Title") }, sel: "input" }, s.say("Avenant · contrat cadre 2027", "Amendment · framework contract 2027"));
    },
    clip: (s) => ({ target: card(s, "Nouveau contrat", "New contract"), pad: 8 }),
  },
  {
    id: "clients-contract",
    view: "wide",
    go: detail("clients", "contract", K.frame),
    ready: "document.querySelector('.kv')",
  },
  // 5.4 notes and comments (on a mission's page)
  {
    id: "clients-notes",
    view: "wide",
    go: detail("missions", "mission", M.diag),
    ready: "document.querySelector('.mp-tabs') && !document.querySelector('.mp-loading')",
    act: async (s) => {
      await s.click({ within: ".mp-tabs", sel: "[role=tab]", text: "Notes" });
      await s.sleep(800);
    },
    clip: { target: ".sheet-body", pad: 0 },
  },
];

export const archives = [
  // 14.1 the rack
  {
    id: "archives-rack",
    view: "wide",
    go: room("archives"),
    ready: "document.querySelector('.sheet-body table tbody tr')",
    act: async (s) => {
      await s.click({ sel: ".sheet-body tbody tr", text: "M-00" });
      await s.wait("document.querySelector('.arc-detail')");
    },
    marks: (s) => [{ sel: ".pill-list", n: 1 }, { sel: ".card", text: s.say("À archiver", "To archive"), smallest: true, n: 2 }, { sel: ".sheet-body table", n: 3 }, { sel: ".arc-detail", n: 4 }],
  },
  // 14.2 documents
  {
    id: "archives-documents",
    view: "wide",
    go: room("archives", "documents"),
    ready: "document.querySelector('.sheet-body table tbody tr')",
    marks: (s) => [{ sel: ".actions", text: s.say("Déposer", "Upload"), smallest: true, n: 1 }, { sel: ".btn.primary", text: s.say("Déposer", "Upload"), n: 2 }, { sel: ".sheet-body table", n: 3 }],
  },
  {
    id: "archives-upload",
    view: "wide",
    go: room("archives", "documents"),
    ready: "document.querySelector('.sheet-body table tbody tr')",
    act: async (s) => {
      await s.click({ sel: ".btn.primary", text: s.say("Déposer", "Upload") });
      await s.wait("document.querySelector('input[type=file]')");
    },
    clip: (s) => ({ target: card(s, "Déposer un document", "Upload a document"), pad: 8 }),
  },
];
