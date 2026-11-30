"use server";

import { requireRouteAccess } from "@/lib/auth/server";
import { getCurrentLocale } from "@/lib/i18n/server";
import { TeamRefusal, addProjectMember, removeProjectMember } from "@/lib/projects/members";
import { canManageBoard } from "@/lib/tickets/board-access";
import { isRefused } from "@/lib/work/db";

export type ProjectMemberActionResult = { ok: true } | { ok: false; error: string };

async function runMemberChange(
  projectId: string,
  userId: string,
  change: (projectId: string, userId: string, actorUserId: string) => Promise<void>,
): Promise<ProjectMemberActionResult> {
  const auth = await requireRouteAccess("projects");
  const isFr = (await getCurrentLocale()) === "fr";

  if (!projectId || !userId) {
    return { ok: false, error: isFr ? "Choisissez une personne." : "Choose a person." };
  }

  // The project's managers: admins, and managers who own it or are on its team.
  if (!(await canManageBoard(auth.role, auth.profile.id, projectId))) {
    return {
      ok: false,
      error: isFr ? "Vous ne pouvez pas gérer l’équipe de cette mission." : "You can't manage this mission's team.",
    };
  }

  try {
    await change(projectId, userId, auth.profile.id);
  } catch (error) {
    // the team's rules say why, in the person's language (lib/projects/members.ts); the database's refusal too
    if (error instanceof TeamRefusal) return { ok: false, error: isFr ? error.fr : error.en };
    if (isRefused(error)) return { ok: false, error: isFr ? "Vous ne pouvez pas gérer l’équipe de cette mission." : "You can't manage this mission's team." };
    console.error("[projects:team]", error instanceof Error ? error.message : error);
    return { ok: false, error: isFr ? "L’équipe n’a pas pu être modifiée." : "The team could not be updated." };
  }

  return { ok: true };
}

export async function addProjectMemberAction(projectId: string, userId: string) {
  return runMemberChange(projectId, userId, addProjectMember);
}

export async function removeProjectMemberAction(projectId: string, userId: string) {
  return runMemberChange(projectId, userId, removeProjectMember);
}
