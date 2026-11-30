import { describe, expect, it } from "vitest";

import { AVATAR_MAX_BYTES, avatarProblem, fullNameProblem, passwordProblem } from "@/lib/auth/profile-rules";

// Settings › My account (2026-11-30, the documentation's findings 46, 48, 53, 54): the same checks in the browser and on
// the server, said in the person's language.

describe("the profile's and the password's rules", () => {
  it("accepts a small PNG, JPG or WebP photo and says why another is refused, in French or English", () => {
    expect(avatarProblem({ type: "image/png", size: 1000 }, "fr")).toBeNull();
    expect(avatarProblem({ type: "image/webp", size: AVATAR_MAX_BYTES }, "en")).toBeNull();
    expect(avatarProblem({ type: "image/gif", size: 10 }, "fr")).toBe("La photo doit être une image PNG, JPG ou WebP.");
    expect(avatarProblem({ type: "image/gif", size: 10 }, "en")).toBe("The photo must be a PNG, JPG or WebP image.");
    expect(avatarProblem({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 }, "fr")).toMatch(/512 Ko/);
    expect(avatarProblem({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 }, "en")).toMatch(/512 KB/);
  });

  it("asks for a full name of 3 characters at least", () => {
    expect(fullNameProblem("  ", "fr")).toBe("Indiquez votre nom complet.");
    expect(fullNameProblem("Al", "en")).toBe("The full name must have at least 3 characters.");
    expect(fullNameProblem("Awa Sy", "fr")).toBeNull();
  });

  it("asks for the current password, a new one of 8 to 128 characters, different from the current one", () => {
    expect(passwordProblem("", "nouveau-mot", "fr")).toBe("Saisissez votre mot de passe actuel.");
    expect(passwordProblem("ancien-mot", "court", "en")).toBe("The new password must have at least 8 characters.");
    expect(passwordProblem("ancien-mot", "x".repeat(129), "fr")).toMatch(/128 caractères au plus/);
    expect(passwordProblem("meme-mot-de-passe", "meme-mot-de-passe", "fr")).toBe("Le nouveau mot de passe doit différer de l'actuel.");
    expect(passwordProblem("ancien-mot", "nouveau-mot", "en")).toBeNull();
  });
});
