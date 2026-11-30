// Settings › My account: what the profile and the password accept, checked the same way in the browser (before
// sending, vanguard/one/Account.tsx) and on the server (app/(app)/settings/profile/actions.ts, lib/auth/actions.ts),
// and said in the person's language (2026-11-30, the documentation's findings 46 and 48).

export type Lang = "fr" | "en";
const say = (lang: Lang, fr: string, en: string) => (lang === "fr" ? fr : en);

/** The photo is stored inline (work.person.avatar_url): small, as every card carries it. */
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const AVATAR_MAX_BYTES = 512 * 1024;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** Why a photo is refused, in the person's language; null when it is accepted. */
export function avatarProblem(file: { type: string; size: number }, lang: Lang): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return say(lang, "La photo doit être une image PNG, JPG ou WebP.", "The photo must be a PNG, JPG or WebP image.");
  if (file.size > AVATAR_MAX_BYTES) return say(lang, "La photo dépasse 512 Ko : choisissez une image plus légère.", "The photo is larger than 512 KB: choose a lighter image.");
  return null;
}

/** Why a full name is refused; null when it is accepted. */
export function fullNameProblem(fullName: string, lang: Lang): string | null {
  const name = fullName.trim();
  if (!name) return say(lang, "Indiquez votre nom complet.", "Enter your full name.");
  if (name.length < 3) return say(lang, "Le nom complet doit compter 3 caractères au moins.", "The full name must have at least 3 characters.");
  return null;
}

/** Why a password change is refused before anything is asked of Firebase; null when it may go on. */
export function passwordProblem(current: string, next: string, lang: Lang): string | null {
  if (typeof current !== "string" || !current) return say(lang, "Saisissez votre mot de passe actuel.", "Enter your current password.");
  if (typeof next !== "string" || next.length < PASSWORD_MIN) return say(lang, "Le nouveau mot de passe doit compter 8 caractères au moins.", "The new password must have at least 8 characters.");
  if (next.length > PASSWORD_MAX) return say(lang, "Le nouveau mot de passe doit compter 128 caractères au plus.", "The new password must have at most 128 characters.");
  if (next === current) return say(lang, "Le nouveau mot de passe doit différer de l'actuel.", "The new password must differ from the current one.");
  return null;
}
