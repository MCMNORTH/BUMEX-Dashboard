import type { Locale } from "@/lib/i18n/config";

// A service's refusal, already said in the person's language (the action passes getCurrentLocale() down): an action
// shows it as it is. Any other error (the database's own English, a failure) is logged on the server and said plainly.
export class Refusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Refusal";
  }
}

/** The person's language: French or English. */
export const tr = (locale: Locale, fr: string, en: string) => (locale === "fr" ? fr : en);

/** The SQLSTATE of a database error ("23505": a unique index; "42501": a row-level security refusal), else "". */
export function sqlState(error: unknown) {
  return typeof error === "object" && error && "code" in error ? String((error as { code: unknown }).code) : "";
}

/** The constraint a database error names (node-pg's `constraint`, else the one quoted in its message), else "". */
export function sqlConstraint(error: unknown) {
  const named = typeof error === "object" && error && "constraint" in error ? (error as { constraint: unknown }).constraint : null;
  if (typeof named === "string" && named) return named;
  const message = error instanceof Error ? error.message : "";
  return message.match(/constraint "([^"]+)"/)?.[1] ?? "";
}

/** A write the database's rules refused (row-level security), by its code or its words. */
export function isRowSecurityRefusal(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  return sqlState(error) === "42501" || message.includes("row-level security");
}
