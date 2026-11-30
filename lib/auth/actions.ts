"use server";

import { getAuthContext } from "@/lib/auth/server";
import { passwordProblem } from "@/lib/auth/profile-rules";
import { callerAddress, signInCheck, signInFailed, signInSucceeded, withThrottle } from "@/lib/auth/throttle";
import { adminAuth } from "@/lib/firebase/admin";
import { createPasswordSession, verifyPassword } from "@/lib/firebase/session";
import { getCurrentSessionUser } from "@/lib/auth/session-user";
import { getCurrentLocale } from "@/lib/i18n/server";

export async function getCurrentProfileAction() {
  const auth = await getAuthContext();
  return auth.profile;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The person changes their own password (Settings › My account; 2026-11-30, the documentation's findings 48 and 54):
// - the current password is asked again and checked with Firebase (a re-authentication), under the sign-in's limits
//   (lib/auth/throttle.ts): a computer left open does not let someone else take the account;
// - every open session of the account ends (another browser, a phone, a cookie taken), as Permissions does when an
//   administrator sets someone's password (lib/erp/permissions.ts setPassword); this browser gets a new session, made
//   with the new password, a second after the revocation (Firebase compares whole seconds);
// - the messages are in the person's language; Firebase's own error is logged, never shown.
// `signedOut`: the password changed but this browser's new session could not be made; the page goes to the sign-in.
export async function updatePasswordAction(currentPassword: string, newPassword: string): Promise<{ error?: string; signedOut?: boolean }> {
  const lang = await getCurrentLocale();
  const fr = lang === "fr";
  const user = await getCurrentSessionUser();

  if (!user?.email) {
    return { error: fr ? "Votre session a expiré. Reconnectez-vous." : "Your session has expired. Please sign in again." };
  }

  const problem = passwordProblem(currentPassword, newPassword, lang);
  if (problem) return { error: problem };

  const email = user.email.trim().toLowerCase();
  const ip = await callerAddress();
  const tooMany = (minutes: number) =>
    fr ? `Trop d'essais. Réessayez dans ${minutes} minute${minutes > 1 ? "s" : ""}.` : `Too many attempts. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`;
  const gate = await withThrottle((tx) => signInCheck(tx, email, ip), { ok: true } as const);
  if (!gate.ok) return { error: tooMany(gate.retryMinutes) };

  try {
    await verifyPassword(email, currentPassword);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "Invalid login credentials") {
      await withThrottle((tx) => signInFailed(tx, email, ip), undefined);
      return { error: fr ? "Le mot de passe actuel est incorrect." : "The current password is incorrect." };
    }
    if (message.startsWith("Too many attempts")) return { error: tooMany(15) };
    console.error("[auth:password] re-authentication", message || error);
    return { error: fr ? "Le mot de passe n'a pas pu être vérifié. Réessayez dans un instant." : "The password could not be checked. Try again in a moment." };
  }
  await withThrottle((tx) => signInSucceeded(tx, email), undefined);

  try {
    await adminAuth().updateUser(user.id, { password: newPassword });
    await adminAuth().revokeRefreshTokens(user.id);
  } catch (error) {
    console.error("[auth:password] update", error instanceof Error ? error.message : error);
    return { error: fr ? "Le mot de passe n'est pas changé. Réessayez dans un instant." : "The password was not changed. Try again in a moment." };
  }

  try {
    await pause(1100);
    await createPasswordSession(email, newPassword);
    console.info("[auth:password]", user.id, "changed their password; the other sessions ended");
    return {};
  } catch (error) {
    console.error("[auth:password] new session", error instanceof Error ? error.message : error);
    return { signedOut: true };
  }
}
