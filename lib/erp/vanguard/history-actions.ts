"use server";

import { getActivityLogs } from "@/lib/activity/service";
import { getActivityEntityUrl, getActivityLabel, getActivityMetadataSummary } from "@/lib/activity/presentation";
import { canRoleAccessRoute } from "@/lib/auth/permissions";
import { requireErpAccess } from "@/lib/erp/server";

// BUMEX One's half of the one History (vanguard/one/History.tsx): its activity log (projects, tickets, clients,
// contracts…), for the people its Activity page was for, cleaned for their role as that page did. The ERP's half is
// the audit log already in Vanguard's state.
export type BumexOneEvent = {
  id: string;
  at: string;
  who: string;
  action: string;
  object: string;
  detail: string;
  url: string | null;
  // what the person's language says of it (vanguard/one/labels.ts): the log's own record
  entity: string;
  metadata: Record<string, unknown>;
};

// status: "not_allowed" when the person's role does not read BUMEX One's log, "failed" when it could not be read; the
// page says either, instead of an empty half (2026-11-30). The 300 lines read are vanguard/one/history-rows.ts's.
export type BumexOneHistory = { events: BumexOneEvent[]; status: "ok" | "not_allowed" | "failed" };

export async function bumexOneHistoryAction(): Promise<BumexOneHistory> {
  const { auth } = await requireErpAccess();
  if (!canRoleAccessRoute(auth.role, "activity")) return { events: [], status: "not_allowed" };
  let activities: Awaited<ReturnType<typeof getActivityLogs>>;
  try {
    activities = await getActivityLogs({ role: auth.role, currentUserId: auth.profile.id, limit: 300 });
  } catch (error) {
    console.error("[history:activity]", error instanceof Error ? error.message : error);
    return { events: [], status: "failed" };
  }
  return {
    status: "ok",
    events: activities.map((a) => ({
      id: a.id,
      at: a.created_at,
      who: a.user?.full_name || a.user?.email || "",
      action: a.action,
      object: getActivityLabel(a.entity_type),
      detail: getActivityMetadataSummary(a) ?? "",
      url: getActivityEntityUrl(a),
      entity: a.entity_type,
      metadata: a.metadata ?? {},
    })),
  };
}
