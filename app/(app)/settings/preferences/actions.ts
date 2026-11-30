"use server";

import { requireAuthenticatedUser } from "@/lib/auth/server";
import { getCurrentLocale } from "@/lib/i18n/server";
import { asPerson } from "@/lib/work/db";

// The messages in the person's language, the database's own error logged and never shown (2026-11-30, finding 47).
export async function updateEmailNotificationsAction(enabled: boolean): Promise<{ error?: string }> {
  const auth = await requireAuthenticatedUser();
  const fr = (await getCurrentLocale()) === "fr";

  if (typeof enabled !== "boolean") {
    return { error: fr ? "Ce choix n'existe pas." : "This choice does not exist." };
  }

  try {
    await asPerson((tx) => tx.query("update work.person set email_notifications = $2 where id = $1", [auth.profile.id, enabled]));
    return {};
  } catch (error) {
    console.error("[settings:preferences]", error instanceof Error ? error.message : error);
    return { error: fr ? "La préférence n'est pas enregistrée. Réessayez dans un instant." : "The preference was not saved. Try again in a moment." };
  }
}
