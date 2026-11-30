"use server";

import { requireRouteAccess } from "@/lib/auth/server";
import { getCurrentLocale } from "@/lib/i18n/server";
import { getProjectById } from "@/lib/projects/service";
import { PlanningRefusal, updateTaskDueDate } from "@/lib/planning/service";
import { getTicketById } from "@/lib/tickets/service";

export type PlanningActionState = {
  error?: string;
  success?: boolean;
};

type Locale = "en" | "fr";
// a refusal in the person's language (Vanguard's FR/EN switch sets the cookie getCurrentLocale() reads; 2026-11-29)
const tr = (locale: Locale, fr: string, en: string) => (locale === "fr" ? fr : en);

async function canManageProjectScope(projectId: string, userId: string) {
  const project = await getProjectById(projectId);

  if (!project) {
    return false;
  }

  return (
    project.owner_id === userId
    || project.members.some((member) => member.user?.id === userId)
  );
}

/** The Week tab's move of a ticket to another day (vanguard/one/Week.tsx). */
export async function updateTaskDueDateAction(
  ticketId: string,
  nextDueDate: string | null,
): Promise<PlanningActionState> {
  const auth = await requireRouteAccess("planning");
  const locale = await getCurrentLocale();
  const ticket = await getTicketById(ticketId, auth.role);

  if (!ticket) {
    return { error: tr(locale, "Ce ticket est introuvable.", "The ticket could not be found.") };
  }

  if (auth.role === "shareholder") {
    return { error: tr(locale, "Les actionnaires consultent le planning sans pouvoir le modifier.", "Shareholders can read the planning, not change it.") };
  }

  if (auth.role === "supervisor") {
    const canManage = await canManageProjectScope(ticket.project_id, auth.profile.id);

    if (!canManage) {
      return { error: tr(locale, "Vous ne replanifiez que les tickets des missions que vous gérez.", "You reschedule only the tickets of the missions you manage.") };
    }
  }

  if (auth.role === "employee" && ticket.assignee_id !== auth.profile.id) {
    return { error: tr(locale, "Vous ne replanifiez que les tickets qui vous sont assignés.", "You reschedule only the tickets assigned to you.") };
  }

  try {
    await updateTaskDueDate(ticketId, nextDueDate, auth.profile.id);
  } catch (error) {
    if (error instanceof PlanningRefusal) return { error: tr(locale, error.fr, error.en) };
    console.error("[planning] reschedule", error instanceof Error ? error.message : error);
    return { error: tr(locale, "Le ticket n’a pas pu être replanifié.", "The ticket could not be rescheduled.") };
  }

  return { success: true };
}
