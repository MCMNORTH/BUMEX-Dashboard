"use server";

import { requireRouteAccess } from "@/lib/auth/server";
import { getCurrentLocale } from "@/lib/i18n/server";
import { generateReport, getReportBuilderData } from "@/lib/reports/service";
import { PERSON_REPORTS, reportProblem, ReportRefusal, safeTimeZone, sayIn } from "@/lib/reports/words";
import type { ReportBuilderData, ReportBuilderFilters, ReportDocument, ReportType } from "@/types/report";

// The activity reports in Vanguard's Reports room (vanguard/one/ActivityReports.tsx): BUMEX One's work summaries,
// built with BUMEX One's report code and the person's rights (an employee reports on their own work). The finance
// templates are left out: BUMEX One's finance records are an archive and the ERP has its own reports.
// Every message is in the person's language (2026-11-30); a template's dates are filled in the browser, on its own
// calendar (lib/reports/words.ts defaultRange: the server's UTC shifted them a day east of UTC).
const ARCHIVED_FINANCE_REPORTS: ReportType[] = ["finance_summary", "shareholder_finance"];

export async function activityReportOptionsAction(): Promise<ReportBuilderData & { me: string; canChoosePerson: boolean }> {
  const auth = await requireRouteAccess("reports");
  const data = await getReportBuilderData(auth.role, auth.profile.id);
  return {
    ...data,
    allowedTypes: data.allowedTypes.filter((type) => !ARCHIVED_FINANCE_REPORTS.includes(type)),
    me: auth.profile.id,
    canChoosePerson: auth.role !== "employee" && auth.role !== "shareholder",
  };
}

export async function activityReportAction(filters: ReportBuilderFilters): Promise<ReportDocument | { error: string }> {
  const auth = await requireRouteAccess("reports");
  const locale = await getCurrentLocale();
  const say = sayIn(locale);
  const data = await getReportBuilderData(auth.role, auth.profile.id);
  if (!data.allowedTypes.includes(filters.type) || ARCHIVED_FINANCE_REPORTS.includes(filters.type)) {
    return { error: say("Ce rapport n’est pas disponible pour votre accès.", "This report is not available to your access.") };
  }
  const problem = reportProblem(filters, say);
  if (problem) return { error: problem };
  const targetUserId = auth.role === "employee" ? auth.profile.id : filters.userId || auth.profile.id;
  const targetName = targetUserId === auth.profile.id ? auth.profile.full_name : data.users.find((user) => user.id === targetUserId)?.full_name;
  if (PERSON_REPORTS.includes(filters.type) && !targetName) {
    return { error: say("Cette personne n’est pas dans votre périmètre.", "This person is not in your scope.") };
  }
  try {
    return await generateReport(filters.type, {
      role: auth.role,
      currentUserId: auth.profile.id,
      targetUserId,
      targetName,
      projectId: filters.type === "project_progress" || filters.type === "project_status" ? filters.projectId : undefined,
      clientId: filters.type === "client_relationship" ? filters.clientId : undefined,
      startDate: filters.startDate,
      endDate: filters.endDate,
      locale,
      timeZone: safeTimeZone(filters.timeZone),
    });
  } catch (error) {
    if (error instanceof ReportRefusal) return { error: error.message };
    console.error("activity report failed", error);
    return { error: say("Le rapport n'a pas pu être généré.", "The report could not be generated.") };
  }
}
