import type { Locale } from "@/lib/i18n/config";
import type { ReportDocument, ReportType } from "@/types/report";

// The activity reports' words, dates and periods, in the person's language (the documentation's findings, 2026-11-30:
// the reports were English only, dated en-US, with a raw ISO "Generated" and a period shifted a day east of UTC).
// Pure: the server builds the reports with it (lib/reports/service.ts), the screen fills its dates with it
// (vanguard/one/ActivityReports.tsx).

export type Say = (fr: string, en: string) => string;

export const sayIn = (locale: Locale): Say => (fr, en) => (locale === "fr" ? fr : en);

/** A report refused for a reason the person can act on, already in their language (a mission not found…). */
export class ReportRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReportRefusal";
  }
}

/** The templates' names, FR / EN: the app says « mission », never "project". */
export const REPORT_TITLES: Record<ReportType, [string, string]> = {
  daily_individual: ["Rapport individuel quotidien", "Daily individual report"],
  weekly_individual: ["Rapport individuel hebdomadaire", "Weekly individual report"],
  weekly_team: ["Rapport d’équipe hebdomadaire", "Weekly team report"],
  project_progress: ["Rapport d’avancement de la mission", "Mission progress report"],
  project_status: ["Rapport de statut de la mission", "Mission status report"],
  finance_summary: ["Rapport de synthèse financière", "Finance summary report"],
  team_workload: ["Rapport de charge de l’équipe", "Team workload report"],
  client_relationship: ["Rapport de relation client", "Client relationship report"],
  shareholder_executive: ["Rapport exécutif actionnaires", "Shareholder executive report"],
  shareholder_monthly: ["Synthèse mensuelle actionnaires", "Monthly shareholder summary"],
  shareholder_portfolio: ["Rapport du portefeuille de missions", "Mission portfolio report"],
  shareholder_finance: ["Rapport de synthèse financière", "Financial summary report"],
  shareholder_risk: ["Rapport feuille de route et risques", "Roadmap and risks report"],
};

export const reportTitle = (type: ReportType, say: Say) => say(...REPORT_TITLES[type]);

/** The templates that pick a person (the others ignore one: the team, the workload, the shareholders'). */
export const PERSON_REPORTS: readonly ReportType[] = ["daily_individual", "weekly_individual"];
export const MISSION_REPORTS: readonly ReportType[] = ["project_progress", "project_status"];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");

/** A real day "yyyy-mm-dd" (no 2026-02-30). */
export function isDay(value: string | null | undefined): value is string {
  if (!value || !DAY.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** A time zone the runtime knows (the browser's, sent with the report), else none (the server's own). */
export function safeTimeZone(timeZone: string | null | undefined): string | undefined {
  if (!timeZone) return undefined;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone }).format(0);
    return timeZone;
  } catch {
    return undefined;
  }
}

/** The local parts of a moment, in that time zone (the server's own without one). */
function parts(date: Date, timeZone?: string) {
  const out = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${out.year}-${out.month}-${out.day}`, time: `${out.hour}:${out.minute}` };
}

/** The day of a date or a moment: a day stays as it is; a moment ("2026-11-29T23:30:00Z") is the person's day. */
export function dayOf(value: string | null | undefined, timeZone?: string): string | null {
  if (!value) return null;
  const head = value.slice(0, 10);
  if (value.length <= 10) return isDay(head) ? head : null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return isDay(head) ? head : null;
  return parts(date, timeZone).day;
}

/** A day as the person reads it: 30/11/2026 in French, "30 Nov 2026" in English; "—" when there is none. */
export function formatDay(value: string | null | undefined, locale: Locale, timeZone?: string): string {
  const day = dayOf(value, timeZone);
  if (!day) return "—";
  const [y, m, d] = day.split("-");
  return locale === "fr" ? `${d}/${m}/${y}` : `${Number(d)} ${MONTHS_EN[Number(m) - 1]} ${y}`;
}

/** A moment, in the person's time zone: « 30/11/2026 à 14:05 » / "30 Nov 2026, 14:05". */
export function formatMoment(iso: string, locale: Locale, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return formatDay(iso, locale, timeZone);
  const { day, time } = parts(date, timeZone);
  return locale === "fr" ? `${formatDay(day, locale)} à ${time}` : `${formatDay(day, locale)}, ${time}`;
}

/** Whether a date or a moment falls in a period of days, both included (the moment's day is the person's). */
export function inPeriod(value: string | null | undefined, startDate: string, endDate: string, timeZone?: string): boolean {
  const day = dayOf(value, timeZone);
  return Boolean(day && day >= startDate && day <= endDate);
}

/** Days added to a day, on the calendar (no time, no time zone). */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + n));
  return `${date.getUTCFullYear()}-${two(date.getUTCMonth() + 1)}-${two(date.getUTCDate())}`;
}

/** Today on the person's calendar (in a browser: its own day, not UTC's). */
export function localToday(now = new Date()): string {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** A template's natural period, ending today: the day; two weeks for a mission's progress; else the last 7 days. */
export function defaultRange(type: ReportType, today: string): { startDate: string; endDate: string } {
  if (type === "daily_individual") return { startDate: today, endDate: today };
  return { startDate: addDays(today, type === "project_progress" ? -13 : -6), endDate: today };
}

/** What is wrong with a request before it is sent, in the person's words; null when it can be generated. */
export function reportProblem(
  input: { type: ReportType | ""; startDate: string; endDate: string; projectId: string; clientId: string },
  say: Say,
): string | null {
  if (!input.type) return say("Choisissez un modèle.", "Choose a template.");
  if (!isDay(input.startDate) || !isDay(input.endDate)) return say("Indiquez les dates du rapport.", "Enter the report’s dates.");
  if (input.startDate > input.endDate) return say("La date de début est après la date de fin.", "The start date is after the end date.");
  if (MISSION_REPORTS.includes(input.type) && !input.projectId) return say("Choisissez une mission.", "Choose a mission.");
  if (input.type === "client_relationship" && !input.clientId) return say("Choisissez un client.", "Choose a client.");
  return null;
}

/** The report as text to copy: title, period, scope, when it was generated, the summary and each section. */
export function textReport(document: Omit<ReportDocument, "text">, locale: Locale, timeZone?: string): string {
  const say = sayIn(locale);
  const lines: string[] = [
    document.title,
    document.subtitle,
    say(`Périmètre : ${document.scopeLabel}`, `Scope: ${document.scopeLabel}`),
    say(`Généré le ${formatMoment(document.generatedAt, locale, timeZone)}`, `Generated ${formatMoment(document.generatedAt, locale, timeZone)}`),
    "",
    document.summary,
    "",
  ];
  for (const section of document.sections) {
    lines.push(section.title);
    lines.push(...(section.items.length ? section.items.map((item) => `- ${item}`) : [say("- Rien à signaler dans cette section.", "- No notable items in this section.")]));
    lines.push("");
  }
  return lines.join("\n").trim();
}

// The states the reports name, as the screens name them (vanguard/one/Mission.tsx, ClientPage.tsx)
const HEALTH: Record<string, [string, string]> = {
  healthy: ["Saine", "Healthy"],
  warning: ["À surveiller", "Warning"],
  attention_needed: ["À suivre", "Needs attention"],
  at_risk: ["À risque", "At risk"],
  delayed: ["En retard", "Delayed"],
};

/** A mission's or a client relationship's health, as its label. */
export function healthLabel(value: string | null | undefined, say: Say): string {
  if (!value) return "—";
  const pair = HEALTH[value];
  if (pair) return say(...pair);
  const words = value.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
