import "server-only";

import {
  getClientById,
  getClientLinkedContracts,
  getClientLinkedDocuments,
  getClientRelationshipSummary,
  getClients,
} from "@/lib/clients/service";
import { getContractsDueForRenewal } from "@/lib/contracts/service";
import type { Locale } from "@/lib/i18n/config";
import { SHAREHOLDER_NOTES_ENTITY_ID } from "@/lib/notes/constants";
import { getNotesForEntity } from "@/lib/notes/service";
import { getProjects, getProjectById } from "@/lib/projects/service";
import { getRoadmapProjects } from "@/lib/roadmap/service";
import {
  getAvailableTeamMembers,
  getOverloadedTeamMembers,
  getTeamMembers,
  getTeamPerformance,
  getTeamWorkload,
  getUserPerformance,
} from "@/lib/team/service";
import { formatDay, healthLabel, inPeriod, ReportRefusal, reportTitle, safeTimeZone, sayIn, textReport } from "@/lib/reports/words";
import { getTickets } from "@/lib/tickets/service";
import type { AppRole } from "@/types/auth";
import type { ReportBuilderData, ReportContext, ReportDocument, ReportType } from "@/types/report";
import type { TicketRecord } from "@/types/ticket";
import { activityText, valueLabel } from "@/vanguard/one/labels";

function getAllowedReportTypes(role: AppRole): ReportType[] {
  // the finance templates read BUMEX One's frozen finance records: left out (the ERP has its own reports)
  if (role === "admin" || role === "manager") {
    return [
      "daily_individual",
      "weekly_individual",
      "weekly_team",
      "project_progress",
      "project_status",
      "team_workload",
      "client_relationship",
      "shareholder_executive",
      "shareholder_monthly",
      "shareholder_portfolio",
      "shareholder_risk",
    ];
  }

  if (role === "supervisor") {
    return [
      "daily_individual",
      "weekly_individual",
      "weekly_team",
      "project_progress",
      "project_status",
      "team_workload",
    ];
  }

  if (role === "employee") {
    return ["daily_individual", "weekly_individual", "weekly_team", "team_workload"];
  }

  return ["shareholder_executive", "shareholder_monthly", "shareholder_portfolio", "shareholder_risk"];
}

// A report's words in the person's language (2026-11-30, the documentation's findings): dates as they read them, in
// their time zone, the codes as their labels, « mission » for a project.
type Words = ReturnType<typeof wordsFor>;

function wordsFor(context: ReportContext) {
  const locale: Locale = context.locale ?? "fr";
  const timeZone = safeTimeZone(context.timeZone);
  const say = sayIn(locale);
  const day = (value: string | null | undefined) => formatDay(value, locale, timeZone);
  /** "3 tickets terminés" / "3 tickets completed": French is singular up to 1, English at 1 only. */
  const count = (n: number, fr: [string, string], en: [string, string]) => `${n} ${locale === "fr" ? fr[n <= 1 ? 0 : 1] : en[n === 1 ? 0 : 1]}`;
  return {
    locale,
    timeZone,
    say,
    day,
    count,
    /** A count in a French sentence: « 1 ticket terminé », « 3 tickets terminés ». */
    fr: (n: number, one: string, many: string) => `${n} ${n <= 1 ? one : many}`,
    /** A count in an English sentence: "1 ticket completed", "3 tickets completed". */
    en: (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`,
    within: (value: string | null | undefined) => inPeriod(value, context.startDate, context.endDate, timeZone),
    period: say(`Du ${day(context.startDate)} au ${day(context.endDate)}`, `${day(context.startDate)} to ${day(context.endDate)}`),
    noMission: say("Sans mission", "No mission"),
    due: (value: string | null | undefined) => (value ? say(`échéance ${day(value)}`, `due ${day(value)}`) : say("sans échéance", "no due date")),
    unassigned: say("Non attribué", "Unassigned"),
  };
}

function isOpen(ticket: TicketRecord) {
  return ticket.status !== "done" && ticket.status !== "archived";
}

function buildReport(params: Omit<ReportDocument, "text">, w: Words): ReportDocument {
  return {
    ...params,
    text: textReport(params, w.locale, w.timeZone),
  };
}

function priorityText(priority: string, w: Words) {
  const label = valueLabel("priority", priority, w.say).toLowerCase();
  return w.say(`priorité ${label}`, `${label} priority`);
}

function formatTicketLine(ticket: TicketRecord, w: Words) {
  return `${ticket.title} / ${ticket.project?.name ?? w.noMission} / ${priorityText(ticket.priority, w)} / ${w.due(ticket.due_date)}`;
}

function formatPreviewLine(ticket: { title: string; project_name?: string | null; due_date: string | null }, w: Words) {
  return `${ticket.title} / ${ticket.project_name ?? w.noMission} / ${w.due(ticket.due_date)}`;
}

function formatProjectLine(project: Awaited<ReturnType<typeof getProjects>>[number], w: Words) {
  const tickets = w.count(project.totalTasks, ["ticket visible", "tickets visibles"], ["visible ticket", "visible tickets"]);
  return w.say(
    `${project.name} / avancement ${project.progress} % / ${healthLabel(project.health, w.say)} / ${tickets}`,
    `${project.name} / ${project.progress}% progress / ${healthLabel(project.health, w.say)} / ${tickets}`,
  );
}

function scopeOfPerson(context: ReportContext, w: Words) {
  return context.targetName ?? w.say("La personne choisie", "The chosen person");
}

async function getShareholderReportData(w: Words) {
  // BUMEX One's finance records are a frozen archive since the ERP keeps the books (2026-10-24): their figures are no
  // longer shown as current here (the documentation's findings, 2026-11-30); the missions, the roadmap, the clients,
  // the renewals and the notes are live
  const [projects, roadmapProjects, clients, renewalContracts, notes] = await Promise.all([
    getProjects(),
    getRoadmapProjects(),
    getClients("shareholder"),
    getContractsDueForRenewal("shareholder"),
    getNotesForEntity("shareholder", SHAREHOLDER_NOTES_ENTITY_ID),
  ]);

  const activeProjects = projects.filter((project) => project.status === "active");
  const atRiskProjects = projects.filter((project) => project.health === "at_risk" || project.health === "delayed");
  const upcomingMilestones = roadmapProjects
    .flatMap((project) =>
      project.milestones
        .filter((milestone) => milestone.status !== "completed" && milestone.status !== "cancelled")
        .map((milestone) => `${milestone.title} / ${project.name} / ${w.due(milestone.due_date)}`),
    )
    .slice(0, 8);
  const strategicClients = clients.filter((client) => client.status === "active" && client.activeProjectsCount >= 2);
  const shareholderNotes = notes
    .filter((note) => note.visibility === "shareholders")
    .filter((note) => !note.archived_at)
    .slice(0, 5)
    .map((note) => `${note.title} / ${note.body}`);
  const renewals = (limit: number) =>
    renewalContracts.slice(0, limit).map((contract) => {
      const days = contract.daysUntilRenewal;
      const when = days === null || days === undefined
        ? w.say("renouvellement non planifié", "renewal not scheduled")
        : w.say(`renouvellement dans ${w.count(days, ["jour", "jours"], ["day", "days"])}`, `renewal in ${w.count(days, ["jour", "jours"], ["day", "days"])}`);
      return `${contract.title} / ${contract.client?.name ?? w.say("Sans client", "No client")} / ${when}`;
    });

  return {
    projects,
    activeProjects,
    atRiskProjects,
    strategicClients,
    renewalContracts,
    renewals,
    upcomingMilestones,
    notesSection: {
      key: "notes" as const,
      title: w.say("Notes de direction visibles des actionnaires", "Management notes visible to shareholders"),
      items: shareholderNotes.length ? shareholderNotes : [w.say("Aucune note de direction visible des actionnaires sur la période.", "No shareholder-visible management notes in the period.")],
    },
    financeSection: {
      key: "blockers" as const,
      title: w.say("Chiffres financiers", "Financial figures"),
      items: [
        w.say(
          "Les chiffres financiers à jour sont dans Rapports › Pilotage et sur la vue Holding · consolidé : la comptabilité se tient dans l’ERP.",
          "Current financial figures are in Reports › Management and on the Holding · consolidated view: the books are kept in the ERP.",
        ),
      ],
    },
  };
}

export async function getReportBuilderData(role: AppRole, currentUserId: string): Promise<ReportBuilderData> {
  const allowedTypes = getAllowedReportTypes(role);
  const [members, projects] = await Promise.all([
    role === "shareholder" ? Promise.resolve([]) : getTeamMembers(role),
    getProjects(),
  ]);
  const clients = role === "admin" || role === "manager" ? await getClients(role) : [];

  return {
    allowedTypes,
    users:
      role === "employee"
        ? members.filter((member) => member.id === currentUserId).map((member) => ({ id: member.id, full_name: member.full_name }))
        : members.map((member) => ({ id: member.id, full_name: member.full_name })),
    projects: projects.map((project) => ({ id: project.id, name: project.name })),
    clients: clients.map((client) => ({ id: client.id, name: client.name })),
  };
}

function ticketSections(
  w: Words,
  lists: { completed: TicketRecord[]; ongoing: string[]; blockers: TicketRecord[]; upcoming: string[]; overdue: TicketRecord[] },
) {
  return [
    { key: "completed_work" as const, title: w.say("Travail terminé", "Completed work"), items: lists.completed.map((ticket) => formatTicketLine(ticket, w)) },
    { key: "ongoing_work" as const, title: w.say("Travail en cours", "Ongoing work"), items: lists.ongoing },
    { key: "blockers" as const, title: w.say("Blocages", "Blockers"), items: lists.blockers.map((ticket) => formatTicketLine(ticket, w)) },
    { key: "upcoming_priorities" as const, title: w.say("Priorités à venir", "Upcoming priorities"), items: lists.upcoming },
    { key: "risks" as const, title: w.say("Risques", "Risks"), items: lists.overdue.map((ticket) => formatTicketLine(ticket, w)) },
  ];
}

export async function generateDailyUserReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const userId = context.targetUserId ?? context.currentUserId;
  const [performance, tickets] = await Promise.all([
    getUserPerformance(userId, context.role),
    getTickets(context.role, { assigneeId: userId }),
  ]);

  const completedToday = tickets.filter((ticket) => ticket.status === "done" && w.within(ticket.updated_at));
  const updatedToday = tickets.filter((ticket) => w.within(ticket.updated_at) && ticket.status !== "done");
  const blockers = tickets.filter((ticket) => ticket.status === "blocked");
  const overdue = tickets.filter((ticket) => ticket.due_date && isOpen(ticket) && ticket.due_date < context.endDate);
  const upcoming = performance?.upcomingDeadlines ?? [];

  return buildReport({
    type: "daily_individual",
    title: reportTitle("daily_individual", w.say),
    subtitle: w.say(`Travail du ${w.day(context.startDate)}`, `Delivery summary for ${w.day(context.startDate)}`),
    scopeLabel: scopeOfPerson(context, w),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(completedToday.length, "ticket terminé", "tickets terminés")}, ${w.fr(updatedToday.length, "mise à jour", "mises à jour")}, ${w.fr(blockers.length, "blocage", "blocages")} et ${w.fr(upcoming.length, "priorité à venir", "priorités à venir")}.`,
      `${w.en(completedToday.length, "ticket completed", "tickets completed")}, ${w.en(updatedToday.length, "active update", "active updates")}, ${w.en(blockers.length, "blocker", "blockers")} and ${w.en(upcoming.length, "upcoming priority item", "upcoming priority items")}.`,
    ),
    sections: ticketSections(w, {
      completed: completedToday,
      ongoing: updatedToday.slice(0, 8).map((ticket) => formatTicketLine(ticket, w)),
      blockers: blockers.slice(0, 6),
      upcoming: upcoming.slice(0, 6).map((ticket) => formatPreviewLine(ticket, w)),
      overdue: overdue.slice(0, 6),
    }),
  }, w);
}

export async function generateWeeklyUserReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const userId = context.targetUserId ?? context.currentUserId;
  const [performance, tickets] = await Promise.all([
    getUserPerformance(userId, context.role),
    getTickets(context.role, { assigneeId: userId }),
  ]);

  const completed = tickets.filter((ticket) => ticket.status === "done" && w.within(ticket.updated_at));
  const ongoing = tickets.filter((ticket) => isOpen(ticket) && (!ticket.updated_at || w.within(ticket.updated_at)));
  const blockers = tickets.filter((ticket) => ticket.status === "blocked");
  const overdue = tickets.filter((ticket) => ticket.due_date && isOpen(ticket) && ticket.due_date < context.endDate);
  const onTime = performance?.onTimeCompletionRate ?? 0;
  const focus = performance?.currentFocus
    ? performance.currentFocus.slice(0, 8).map((ticket) => `${ticket.title} / ${ticket.project_name ?? w.noMission} / ${valueLabel("ticket", ticket.status, w.say)}`)
    : ongoing.slice(0, 8).map((ticket) => formatTicketLine(ticket, w));

  return buildReport({
    type: "weekly_individual",
    title: reportTitle("weekly_individual", w.say),
    subtitle: w.period,
    scopeLabel: scopeOfPerson(context, w),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(completed.length, "ticket terminé", "tickets terminés")} sur la période, ${onTime} % terminés à temps et ${w.fr(blockers.length, "blocage visible", "blocages visibles")}.`,
      `${w.en(completed.length, "ticket completed", "tickets completed")} this period, ${onTime}% on-time completion and ${w.en(blockers.length, "visible blocker", "visible blockers")}.`,
    ),
    sections: ticketSections(w, {
      completed,
      ongoing: focus,
      blockers: blockers.slice(0, 6),
      upcoming: (performance?.upcomingDeadlines ?? []).slice(0, 6).map((ticket) => formatPreviewLine(ticket, w)),
      overdue: overdue.slice(0, 6),
    }),
  }, w);
}

export async function generateTeamReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const [performance, tickets] = await Promise.all([
    getTeamPerformance(context.role, context.currentUserId),
    getTickets(context.role),
  ]);

  const completed = tickets.filter((ticket) => ticket.status === "done" && w.within(ticket.updated_at));
  const blockers = tickets.filter((ticket) => ticket.status === "blocked");
  const overdue = tickets.filter((ticket) => ticket.due_date && isOpen(ticket) && ticket.due_date < context.endDate);
  const upcoming = tickets
    .filter((ticket) => ticket.due_date && isOpen(ticket) && ticket.due_date >= context.startDate)
    .sort((left, right) => (left.due_date ?? "").localeCompare(right.due_date ?? ""))
    .slice(0, 8);

  return buildReport({
    type: "weekly_team",
    title: reportTitle("weekly_team", w.say),
    subtitle: w.period,
    scopeLabel: w.say("L’équipe visible", "Visible team scope"),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(performance.completedThisWeek, "élément terminé", "éléments terminés")}, ${performance.onTimeCompletionRate} % terminés à temps, ${w.fr(performance.blockedTickets, "blocage", "blocages")} et ${w.fr(performance.activeWorkload, "élément en cours", "éléments en cours")}.`,
      `${w.en(performance.completedThisWeek, "completed item", "completed items")}, ${performance.onTimeCompletionRate}% on-time completion, ${w.en(performance.blockedTickets, "blocker", "blockers")} and ${w.en(performance.activeWorkload, "active work item", "active work items")}.`,
    ),
    sections: [
      {
        key: "summary",
        title: w.say("Synthèse", "Summary"),
        items: [
          w.say(`Délai moyen de réalisation : ${performance.averageCompletionDays} j`, `Average completion time: ${performance.averageCompletionDays} days`),
          w.say(`Éléments en retard : ${performance.overdueTickets}`, `Overdue work items: ${performance.overdueTickets}`),
          w.say(`Terminés ce mois-ci : ${performance.completedThisMonth}`, `Completed this month: ${performance.completedThisMonth}`),
        ],
      },
      ...ticketSections(w, {
        completed: completed.slice(0, 10),
        ongoing: tickets.filter(isOpen).slice(0, 10).map((ticket) => formatTicketLine(ticket, w)),
        blockers: blockers.slice(0, 8),
        upcoming: upcoming.map((ticket) => formatTicketLine(ticket, w)),
        overdue: overdue.slice(0, 8),
      }),
    ],
  }, w);
}

function missionMissing(w: Words): never {
  throw new ReportRefusal(w.say("Choisissez une mission.", "Choose a mission."));
}

function missionSummary(project: NonNullable<Awaited<ReturnType<typeof getProjectById>>>, w: Words) {
  return [
    formatProjectLine(project, w),
    w.say(`Client : ${project.client?.name ?? "aucun"}`, `Client: ${project.client?.name ?? "none"}`),
    w.say(`Responsable : ${project.owner?.full_name ?? w.unassigned}`, `Lead: ${project.owner?.full_name ?? w.unassigned}`),
  ];
}

export async function generateProjectReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  if (!context.projectId) missionMissing(w);

  const [project, tickets] = await Promise.all([
    getProjectById(context.projectId),
    getTickets(context.role, { projectId: context.projectId }),
  ]);

  if (!project) {
    throw new ReportRefusal(w.say("Cette mission est introuvable.", "This mission could not be found."));
  }

  const completed = tickets.filter((ticket) => ticket.status === "done" && w.within(ticket.updated_at));
  const ongoing = tickets.filter(isOpen);
  const blockers = tickets.filter((ticket) => ticket.status === "blocked");
  const overdue = tickets.filter((ticket) => ticket.due_date && isOpen(ticket) && ticket.due_date < context.endDate);
  const health = healthLabel(project.health, w.say).toLowerCase();

  return buildReport({
    type: "project_progress",
    title: reportTitle("project_progress", w.say),
    subtitle: `${project.name} / ${w.period}`,
    scopeLabel: project.name,
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `Mission avancée à ${project.progress} %, santé : ${health}, ${w.fr(completed.length, "ticket terminé", "tickets terminés")} et ${w.fr(blockers.length, "blocage", "blocages")}.`,
      `${project.progress}% mission progress, ${health} health, ${w.en(completed.length, "completed ticket", "completed tickets")} and ${w.en(blockers.length, "blocker", "blockers")}.`,
    ),
    sections: [
      { key: "summary", title: w.say("Synthèse", "Summary"), items: missionSummary(project, w) },
      ...ticketSections(w, {
        completed,
        ongoing: ongoing.slice(0, 10).map((ticket) => formatTicketLine(ticket, w)),
        blockers: blockers.slice(0, 8),
        upcoming: project.upcomingDeadlines.slice(0, 8).map((ticket) => `${ticket.title} / ${w.due(ticket.due_date)}`),
        overdue: overdue.slice(0, 8),
      }),
    ],
  }, w);
}

export async function generateProjectStatusReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  if (!context.projectId) missionMissing(w);

  const [project, tickets, roadmapProjects] = await Promise.all([
    getProjectById(context.projectId),
    getTickets(context.role, { projectId: context.projectId }),
    getRoadmapProjects(),
  ]);

  if (!project) {
    throw new ReportRefusal(w.say("Cette mission est introuvable.", "This mission could not be found."));
  }

  const projectRoadmap = roadmapProjects.find((item) => item.id === context.projectId);
  const completedTickets = tickets.filter((ticket) => ticket.status === "done");
  const openTickets = tickets.filter(isOpen);
  const overdueTickets = tickets.filter((ticket) => ticket.due_date && isOpen(ticket) && ticket.due_date < context.endDate);
  const milestones = (projectRoadmap?.milestones ?? [])
    .filter((milestone) => milestone.status !== "completed" && milestone.status !== "cancelled")
    .slice(0, 6)
    .map((milestone) => `${milestone.title} / ${w.due(milestone.due_date)} / ${valueLabel("milestone", milestone.status, w.say)}`);
  const recentActivity = project.recentActivity.slice(0, 6).map((activity) => `${activityText(activity.action, w.say)} / ${w.day(activity.created_at)}`);

  return buildReport({
    type: "project_status",
    title: reportTitle("project_status", w.say),
    subtitle: `${project.name} / ${w.period}`,
    scopeLabel: project.name,
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `Avancement ${project.progress} %, ${w.fr(openTickets.length, "ticket ouvert", "tickets ouverts")}, ${w.fr(completedTickets.length, "ticket terminé", "tickets terminés")} et ${w.fr(overdueTickets.length, "élément en retard", "éléments en retard")} sur la mission.`,
      `${project.progress}% progress, ${w.en(openTickets.length, "open ticket", "open tickets")}, ${w.en(completedTickets.length, "completed ticket", "completed tickets")} and ${w.en(overdueTickets.length, "overdue item", "overdue items")} on the mission.`,
    ),
    sections: [
      { key: "summary", title: w.say("Vue d’ensemble de la mission", "Mission overview"), items: missionSummary(project, w) },
      { key: "ongoing_work", title: w.say("Tickets ouverts", "Open tickets"), items: openTickets.slice(0, 10).map((ticket) => formatTicketLine(ticket, w)) },
      { key: "completed_work", title: w.say("Tickets terminés", "Completed tickets"), items: completedTickets.slice(0, 10).map((ticket) => formatTicketLine(ticket, w)) },
      { key: "risks", title: w.say("Tickets en retard", "Overdue tickets"), items: overdueTickets.slice(0, 8).map((ticket) => formatTicketLine(ticket, w)) },
      { key: "upcoming_priorities", title: w.say("Jalons à venir", "Upcoming milestones"), items: milestones },
      { key: "blockers", title: w.say("Activité récente", "Recent activity"), items: recentActivity },
    ],
  }, w);
}

export async function generateTeamWorkloadReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const [workload, performance, availableMembers, overloadedMembers] = await Promise.all([
    getTeamWorkload(context.role, context.currentUserId),
    getTeamPerformance(context.role, context.currentUserId),
    getAvailableTeamMembers(context.role, context.currentUserId),
    getOverloadedTeamMembers(context.role, context.currentUserId),
  ]);
  const load = (n: number) => w.say(`charge ${n} %`, `${n}% utilization`);

  return buildReport({
    type: "team_workload",
    title: reportTitle("team_workload", w.say),
    subtitle: w.period,
    scopeLabel: w.say("La charge de l’équipe visible", "Visible team workload"),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(workload.length, "membre visible", "membres visibles")}, ${w.fr(overloadedMembers.length, "en surcharge", "en surcharge")}, ${w.fr(availableMembers.length, "disponible", "disponibles")} et ${w.fr(performance.blockedTickets, "blocage", "blocages")}.`,
      `${w.en(workload.length, "visible team member", "visible team members")}, ${w.en(overloadedMembers.length, "overloaded", "overloaded")}, ${w.en(availableMembers.length, "available", "available")} and ${w.en(performance.blockedTickets, "blocker", "blockers")}.`,
    ),
    sections: [
      { key: "summary", title: w.say("Vue d’ensemble de la charge", "Workload overview"), items: workload.slice(0, 10).map((member) => `${member.full_name} / ${w.count(member.active_work_items, ["élément actif", "éléments actifs"], ["active item", "active items"])} / ${load(member.utilization_percentage)}`) },
      { key: "ongoing_work", title: w.say("Travail en retard", "Overdue work"), items: workload.filter((member) => member.overdue_items > 0).slice(0, 8).map((member) => `${member.full_name} / ${w.count(member.overdue_items, ["élément en retard", "éléments en retard"], ["overdue item", "overdue items"])}`) },
      { key: "upcoming_priorities", title: w.say("Disponibilités", "Available capacity"), items: availableMembers.slice(0, 8).map((member) => `${member.full_name} / ${load(member.utilization_percentage)} / ${w.say(`capacité ${member.weekly_capacity_hours} h`, `${member.weekly_capacity_hours}h capacity`)}`) },
      { key: "blockers", title: w.say("Blocages", "Blockers"), items: performance.blockersSummary.slice(0, 8).map((item) => `${item.projectName} / ${w.count(item.count, ["blocage", "blocages"], ["blocker", "blockers"])}`) },
      { key: "risks", title: w.say("Risques de charge", "Capacity risks"), items: overloadedMembers.slice(0, 8).map((member) => `${member.full_name} / ${load(member.utilization_percentage)} / ${w.count(member.overdue_items, ["élément en retard", "éléments en retard"], ["overdue item", "overdue items"])}`) },
    ],
  }, w);
}

export async function generateClientRelationshipReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  if (!context.clientId) {
    throw new ReportRefusal(w.say("Choisissez un client.", "Choose a client."));
  }

  const [client, summary, contracts, documents] = await Promise.all([
    getClientById(context.clientId, context.role),
    getClientRelationshipSummary(context.clientId, context.role),
    getClientLinkedContracts(context.clientId, context.role),
    getClientLinkedDocuments(context.clientId, context.role),
  ]);

  if (!client) {
    throw new ReportRefusal(w.say("Ce client est introuvable.", "This client could not be found."));
  }

  return buildReport({
    type: "client_relationship",
    title: reportTitle("client_relationship", w.say),
    subtitle: `${client.name} / ${w.period}`,
    scopeLabel: client.name,
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(summary.activeProjects, "mission active", "missions actives")}, ${w.fr(summary.openTickets, "ticket ouvert", "tickets ouverts")}, ${w.fr(summary.activeContracts, "contrat actif", "contrats actifs")} et ${w.fr(documents.length, "document visible", "documents visibles")} pour ce client.`,
      `${w.en(summary.activeProjects, "active mission", "active missions")}, ${w.en(summary.openTickets, "open ticket", "open tickets")}, ${w.en(summary.activeContracts, "active contract", "active contracts")} and ${w.en(documents.length, "visible document", "visible documents")} for this client.`,
    ),
    sections: [
      {
        key: "summary",
        title: w.say("Vue d’ensemble du client", "Client overview"),
        items: [
          w.say(`Statut : ${valueLabel("client", client.status, w.say)}`, `Status: ${valueLabel("client", client.status, w.say)}`),
          w.say(`Santé de la relation : ${healthLabel(summary.relationshipHealth, w.say)}`, `Relationship health: ${healthLabel(summary.relationshipHealth, w.say)}`),
          w.say(`Responsable du compte : ${client.accountManager?.full_name ?? w.unassigned}`, `Account manager: ${client.accountManager?.full_name ?? w.unassigned}`),
        ],
      },
      {
        key: "ongoing_work",
        title: w.say("Missions actives", "Active missions"),
        items: client.linkedProjects.slice(0, 8).map((project) => w.say(`${project.name} / avancement ${project.progress} % / ${healthLabel(project.health, w.say)}`, `${project.name} / ${project.progress}% progress / ${healthLabel(project.health, w.say)}`)),
      },
      {
        key: "completed_work",
        title: w.say("Contrats", "Contracts summary"),
        items: contracts.slice(0, 8).map((contract) => `${contract.title} / ${valueLabel("contract", contract.status, w.say)} / ${contract.renewal_date ? w.say(`renouvellement ${w.day(contract.renewal_date)}`, `renewal ${w.day(contract.renewal_date)}`) : w.say("renouvellement non planifié", "renewal not scheduled")}`),
      },
      { key: "blockers", title: w.say("Activité récente", "Recent activity"), items: client.recentActivity.slice(0, 8).map((activity) => `${activityText(activity.action, w.say)} / ${w.day(activity.created_at)}`) },
      {
        key: "upcoming_priorities",
        title: w.say("Documents et échéances", "Documents and deadlines"),
        items: [
          w.say(`Documents visibles : ${documents.length}`, `Visible documents: ${documents.length}`),
          w.say(`Documents archivés : ${summary.archivedDocumentsCount}`, `Archived documents: ${summary.archivedDocumentsCount}`),
          w.say(`Prochaine échéance de mission : ${summary.upcomingProjectDeadline?.name ?? "aucune"}`, `Upcoming mission deadline: ${summary.upcomingProjectDeadline?.name ?? "none"}`),
        ],
      },
      {
        key: "risks",
        title: w.say("Risques de la relation", "Relationship risks"),
        items: [
          w.say(`Tickets en retard : ${summary.overdueTickets}`, `Overdue tickets: ${summary.overdueTickets}`),
          w.say(`Missions en retard : ${summary.delayedProjects}`, `Delayed missions: ${summary.delayedProjects}`),
          w.say(`Contrats expirés : ${summary.expiredContracts}`, `Expired contracts: ${summary.expiredContracts}`),
        ],
      },
    ],
  }, w);
}

export async function generateShareholderExecutiveReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const data = await getShareholderReportData(w);

  return buildReport({
    type: "shareholder_executive",
    title: reportTitle("shareholder_executive", w.say),
    subtitle: w.period,
    scopeLabel: w.say("Synthèse exécutive", "Executive summary"),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(data.projects.length, "mission au portefeuille", "missions au portefeuille")}, ${w.fr(data.upcomingMilestones.length, "jalon à venir", "jalons à venir")}, ${w.fr(data.atRiskProjects.length, "mission à risque ou en retard", "missions à risque ou en retard")} et ${w.fr(data.renewalContracts.length, "renouvellement à suivre", "renouvellements à suivre")}.`,
      `${w.en(data.projects.length, "portfolio mission", "portfolio missions")}, ${w.en(data.upcomingMilestones.length, "upcoming milestone", "upcoming milestones")}, ${w.en(data.atRiskProjects.length, "mission at risk or delayed", "missions at risk or delayed")} and ${w.en(data.renewalContracts.length, "renewal to watch", "renewals to watch")}.`,
    ),
    sections: [
      {
        key: "summary",
        title: w.say("Synthèse exécutive", "Executive summary"),
        items: [
          w.say(`Missions actives : ${data.activeProjects.length}`, `Active missions: ${data.activeProjects.length}`),
          w.say(`Clients stratégiques : ${data.strategicClients.length}`, `Strategic clients: ${data.strategicClients.length}`),
          w.say(`Renouvellements à suivre : ${data.renewalContracts.length}`, `Renewals to watch: ${data.renewalContracts.length}`),
        ],
      },
      { key: "completed_work", title: w.say("État du portefeuille de missions", "Mission portfolio status"), items: data.projects.slice(0, 8).map((project) => formatProjectLine(project, w)) },
      { key: "ongoing_work", title: w.say("Feuille de route", "Roadmap"), items: data.upcomingMilestones.slice(0, 8) },
      data.financeSection,
      { key: "upcoming_priorities", title: w.say("Priorités à venir", "Upcoming priorities"), items: data.renewals(8) },
      { key: "risks", title: w.say("Risques", "Risks"), items: data.atRiskProjects.slice(0, 8).map((project) => formatProjectLine(project, w)) },
      data.notesSection,
    ],
  }, w);
}

export async function generateShareholderMonthlyReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const data = await getShareholderReportData(w);

  return buildReport({
    type: "shareholder_monthly",
    title: reportTitle("shareholder_monthly", w.say),
    subtitle: w.period,
    scopeLabel: w.say("Synthèse mensuelle", "Monthly summary"),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(data.activeProjects.length, "mission active", "missions actives")} et ${w.fr(data.atRiskProjects.length, "mission demande", "missions demandent")} de l’attention.`,
      `${w.en(data.activeProjects.length, "active mission", "active missions")} and ${w.en(data.atRiskProjects.length, "mission needing", "missions needing")} attention.`,
    ),
    sections: [
      {
        key: "summary",
        title: w.say("Synthèse exécutive", "Executive summary"),
        items: [
          w.say(`Missions au portefeuille : ${data.projects.length}`, `Portfolio missions: ${data.projects.length}`),
          w.say(`Clients stratégiques : ${data.strategicClients.length}`, `Strategic clients: ${data.strategicClients.length}`),
          w.say(`Renouvellements à suivre : ${data.renewalContracts.length}`, `Renewals to watch: ${data.renewalContracts.length}`),
        ],
      },
      { key: "completed_work", title: w.say("État du portefeuille de missions", "Mission portfolio status"), items: data.projects.slice(0, 8).map((project) => formatProjectLine(project, w)) },
      { key: "ongoing_work", title: w.say("Jalons clés", "Key milestones"), items: data.upcomingMilestones },
      data.financeSection,
      { key: "upcoming_priorities", title: w.say("Priorités à venir", "Upcoming priorities"), items: data.renewals(6) },
      { key: "risks", title: w.say("Risques", "Risks"), items: data.atRiskProjects.slice(0, 6).map((project) => formatProjectLine(project, w)) },
      data.notesSection,
    ],
  }, w);
}

export async function generateShareholderPortfolioReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const data = await getShareholderReportData(w);

  return buildReport({
    type: "shareholder_portfolio",
    title: reportTitle("shareholder_portfolio", w.say),
    subtitle: w.period,
    scopeLabel: w.say("Vue du portefeuille", "Portfolio view"),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(data.projects.length, "mission visible", "missions visibles")}, dont ${data.activeProjects.length} active(s) et ${data.atRiskProjects.length} à risque ou en retard.`,
      `${w.en(data.projects.length, "visible mission", "visible missions")}, ${data.activeProjects.length} active and ${data.atRiskProjects.length} at risk or delayed.`,
    ),
    sections: [
      {
        key: "summary",
        title: w.say("Synthèse exécutive", "Executive summary"),
        items: [
          w.say(`Missions actives : ${data.activeProjects.length}`, `Active missions: ${data.activeProjects.length}`),
          w.say(`Missions terminées : ${data.projects.filter((project) => project.status === "completed").length}`, `Completed missions: ${data.projects.filter((project) => project.status === "completed").length}`),
          w.say(`Missions en retard : ${data.projects.filter((project) => project.health === "delayed").length}`, `Delayed missions: ${data.projects.filter((project) => project.health === "delayed").length}`),
        ],
      },
      { key: "completed_work", title: w.say("État du portefeuille de missions", "Mission portfolio status"), items: data.projects.slice(0, 10).map((project) => formatProjectLine(project, w)) },
      { key: "ongoing_work", title: w.say("Jalons clés", "Key milestones"), items: data.upcomingMilestones },
      data.financeSection,
      {
        key: "upcoming_priorities",
        title: w.say("Priorités à venir", "Upcoming priorities"),
        items: data.activeProjects.flatMap((project) => project.upcomingDeadlines.slice(0, 1).map((ticket) => `${project.name} / ${ticket.title} / ${w.due(ticket.due_date)}`)).slice(0, 8),
      },
      { key: "risks", title: w.say("Risques", "Risks"), items: data.atRiskProjects.slice(0, 8).map((project) => formatProjectLine(project, w)) },
      data.notesSection,
    ],
  }, w);
}

export async function generateShareholderRiskReport(context: ReportContext): Promise<ReportDocument> {
  const w = wordsFor(context);
  const data = await getShareholderReportData(w);

  return buildReport({
    type: "shareholder_risk",
    title: reportTitle("shareholder_risk", w.say),
    subtitle: w.period,
    scopeLabel: w.say("Feuille de route et risques", "Roadmap and risk view"),
    generatedAt: new Date().toISOString(),
    summary: w.say(
      `${w.fr(data.upcomingMilestones.length, "jalon visible", "jalons visibles")}, ${w.fr(data.atRiskProjects.length, "mission à risque", "missions à risque")} et ${w.fr(data.renewalContracts.length, "renouvellement à suivre", "renouvellements à suivre")}.`,
      `${w.en(data.upcomingMilestones.length, "visible milestone", "visible milestones")}, ${w.en(data.atRiskProjects.length, "mission at risk", "missions at risk")} and ${w.en(data.renewalContracts.length, "renewal to watch", "renewals to watch")}.`,
    ),
    sections: [
      {
        key: "summary",
        title: w.say("Synthèse exécutive", "Executive summary"),
        items: [
          w.say(`Missions à risque ou en retard : ${data.atRiskProjects.length}`, `Missions at risk or delayed: ${data.atRiskProjects.length}`),
          w.say(`Renouvellements à suivre : ${data.renewalContracts.length}`, `Renewals to watch: ${data.renewalContracts.length}`),
        ],
      },
      { key: "completed_work", title: w.say("État du portefeuille de missions", "Mission portfolio status"), items: data.projects.slice(0, 8).map((project) => formatProjectLine(project, w)) },
      { key: "ongoing_work", title: w.say("Jalons clés", "Key milestones"), items: data.upcomingMilestones },
      data.financeSection,
      { key: "upcoming_priorities", title: w.say("Priorités à venir", "Upcoming priorities"), items: data.renewals(6) },
      { key: "risks", title: w.say("Risques", "Risks"), items: data.atRiskProjects.slice(0, 8).map((project) => formatProjectLine(project, w)) },
      data.notesSection,
    ],
  }, w);
}

export async function generateReport(type: ReportType, context: ReportContext): Promise<ReportDocument> {
  switch (type) {
    case "daily_individual":
      return generateDailyUserReport(context);
    case "weekly_individual":
      return generateWeeklyUserReport(context);
    case "weekly_team":
      return generateTeamReport(context);
    case "project_progress":
      return generateProjectReport(context);
    case "project_status":
      return generateProjectStatusReport(context);
    case "team_workload":
      return generateTeamWorkloadReport(context);
    case "client_relationship":
      return generateClientRelationshipReport(context);
    case "shareholder_executive":
      return generateShareholderExecutiveReport(context);
    case "shareholder_monthly":
      return generateShareholderMonthlyReport(context);
    case "shareholder_portfolio":
      return generateShareholderPortfolioReport(context);
    case "shareholder_risk":
      return generateShareholderRiskReport(context);
    default:
      // finance_summary, shareholder_finance: BUMEX One's frozen finance records, no longer reported on
      throw new ReportRefusal(sayIn(context.locale ?? "fr")("Ce rapport n’est pas disponible.", "This report is not available."));
  }
}

export { getAllowedReportTypes };
