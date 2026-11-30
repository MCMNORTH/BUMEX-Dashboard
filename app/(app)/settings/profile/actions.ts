"use server";

import { avatarProblem, fullNameProblem } from "@/lib/auth/profile-rules";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { getCurrentLocale } from "@/lib/i18n/server";
import { asPerson } from "@/lib/work/db";

export type ProfileSettingsActionState = {
  error?: string;
  success?: string;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

// The messages in the person's language, the database's own error logged and never shown (2026-11-30, finding 46).
export async function updateProfileSettingsAction(
  _prevState: ProfileSettingsActionState,
  formData: FormData,
): Promise<ProfileSettingsActionState> {
  const auth = await requireAuthenticatedUser();
  const lang = await getCurrentLocale();
  const fr = lang === "fr";

  const fullName = getString(formData, "full_name");
  const phone = getString(formData, "phone");
  const jobTitle = getString(formData, "job_title");

  const nameError = fullNameProblem(fullName, lang);
  if (nameError) return { error: nameError };

  let nextAvatarUrl = auth.profile.avatar_url ?? null;
  const file = formData.get("avatar_file");
  if (file instanceof File && file.size > 0) {
    const avatarError = avatarProblem(file, lang);
    if (avatarError) return { error: avatarError };
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    nextAvatarUrl = `data:${file.type};base64,${base64}`;
  }

  try {
    await asPerson((tx) =>
      tx.query("update work.person set full_name = $2, avatar_url = $3, phone = $4, job_title = $5 where id = $1", [
        auth.profile.id, fullName, nextAvatarUrl, phone || null, jobTitle || null,
      ]),
    );
  } catch (error) {
    console.error("[settings:profile]", error instanceof Error ? error.message : error);
    return { error: fr ? "Le profil n'est pas enregistré. Réessayez dans un instant." : "The profile was not saved. Try again in a moment." };
  }

  return { success: fr ? "Profil enregistré" : "Profile saved" };
}
