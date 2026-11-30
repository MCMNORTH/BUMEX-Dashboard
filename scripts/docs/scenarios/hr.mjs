// Part 12 · HR and payroll (docs/user/<lang>/hr/*.md), as the administrator (El Havedh Mohamed Saleh) on BUMEX
// Advisory: six employees (the four team members linked to their people by e-mail, two more), the payroll of August to
// October posted, November to simulate (office.mjs).

const go = (tab) => `/vanguard?room=hr&tab=${tab}`;
const ready = "document.querySelector('.sheet-body tbody tr:not(.sk-row)')";
const COUMBA = "00000000-0000-4000-9000-000000000003";
const month = (s, value) => s.type(".sheet-body input[type=month]", value, { wait: 800 });

export const hr = [
  // 12.1 people
  {
    id: "hr-people",
    view: "wide",
    go: go("people"),
    ready,
    marks: (s) => [{ label: s.say("Entité", "Entity"), n: 1 }, { sel: "th", text: s.say("Fiche RH", "HR record"), n: 2 }],
  },
  {
    id: "hr-person",
    view: "wide",
    go: go(`person%3A${COUMBA}`),
    ready: "document.querySelector('.pv-top') && !document.querySelector('[aria-busy=\"true\"]')",
  },
  // 12.2 employee records
  {
    id: "hr-employees",
    view: "wide",
    go: go("employees"),
    ready,
    marks: (s) => [{ sel: ".btn.sm.primary", text: s.say("Nouveau collaborateur", "New employee") }],
  },
  {
    id: "hr-employee-sheet",
    view: "wide",
    go: go("employees"),
    ready,
    act: async (s) => {
      await s.click({ sel: ".sheet-body tbody tr", text: "Coumba" });
      await s.wait("document.querySelector('aside.side')");
    },
    marks: (s) => [{ sel: "aside.side .card", text: s.say("Bulletin estimé", "Estimated payslip"), smallest: true }],
  },
  // 12.3 payroll rules
  {
    id: "hr-rules",
    view: "wide",
    go: go("rules"),
    ready: "document.querySelector('.sheet-body table')",
  },
  // 12.4 the month's payroll: a simulation, then a posted month
  {
    id: "hr-payroll",
    view: "wide",
    go: go("payroll"),
    ready,
    act: (s) => month(s, "2026-11"),
    marks: [{ sel: ".sheet-body input[type=month]", n: 1 }, { sel: "aside.side .btn.primary", n: 2 }],
  },
  {
    id: "hr-payroll-posted",
    view: "wide",
    go: go("payroll"),
    ready,
    act: (s) => month(s, "2026-10"),
    clip: { target: "aside.side", pad: 8 },
  },
  // 12.5 headcount and statements
  {
    id: "hr-headcount",
    view: "wide",
    go: go("headcount"),
    ready: "document.querySelector('.sheet-body table')",
  },
  {
    id: "hr-statements",
    view: "wide",
    go: go("statements"),
    ready,
  },
];
