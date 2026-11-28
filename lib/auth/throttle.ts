import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { isErpDatabaseConfigured } from "@/lib/erp/db";
import { asSystem, type Tx } from "@/lib/work/db";

// Sign-in and password-reset limits (asked on 2026-11-28; db/erp/migrations/0022_sign_in_throttle.sql). Google's own
// throttling stays; this adds ours, shared by every instance of the app:
// - a sign-in address: 5 failures in 15 minutes, then refused until the oldest of them is 15 minutes old;
// - a caller (IP): 20 failed sign-ins in 15 minutes, whatever the addresses (several accounts tried from one place);
// - a reset link: 3 requests an hour per address, 10 per caller; beyond, the page answers the same but sends nothing.
// A successful sign-in clears its address's failures. The database unreachable, nobody is locked out: the limits are
// skipped (Google's remain) rather than the sign-in refused.
export const LIMITS = {
  signIn: { perAddress: 5, perCaller: 20, minutes: 15 },
  reset: { perAddress: 3, perCaller: 10, minutes: 60 },
} as const;

type Verdict = { ok: true } | { ok: false; retryMinutes: number };

const fingerprint = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32);

// The caller's address as Google's front end gives it (the first of X-Forwarded-For). A caller can prefix a false one,
// which only escapes the per-caller limit: the per-address limit holds whatever the IP.
export async function callerAddress(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
}

// ---- the counting, in a transaction of the server's own session (tested on the database: vanguard.test.ts) ----

async function recent(tx: Tx, key: string, minutes: number): Promise<{ n: number; oldest: string | null }> {
  const [row] = await tx.query<{ n: number; oldest: string | null }>(
    "select count(*)::int as n, min(at)::text as oldest from work.auth_attempt where key = $1 and at > now() - make_interval(mins => $2)",
    [key, minutes],
  );
  return row;
}

async function verdict(tx: Tx, checks: [string, number][], minutes: number): Promise<Verdict> {
  for (const [key, limit] of checks) {
    const { n, oldest } = await recent(tx, key, minutes);
    if (n >= limit && oldest) {
      const [{ wait }] = await tx.query<{ wait: number }>("select ceil(extract(epoch from ($1::timestamptz + make_interval(mins => $2) - now())) / 60)::int as wait", [oldest, minutes]);
      return { ok: false, retryMinutes: Math.max(1, wait) };
    }
  }
  return { ok: true };
}

async function record(tx: Tx, keys: string[]) {
  await tx.query("delete from work.auth_attempt where at < now() - interval '1 day'");
  for (const key of keys) await tx.query("insert into work.auth_attempt (key) values ($1)", [key]);
}

export function signInCheck(tx: Tx, email: string, ip: string): Promise<Verdict> {
  return verdict(tx, [[`email:${fingerprint(email)}`, LIMITS.signIn.perAddress], [`ip:${ip}`, LIMITS.signIn.perCaller]], LIMITS.signIn.minutes);
}

export function signInFailed(tx: Tx, email: string, ip: string) {
  return record(tx, [`email:${fingerprint(email)}`, `ip:${ip}`]);
}

export async function signInSucceeded(tx: Tx, email: string) {
  await tx.query("delete from work.auth_attempt where key = $1", [`email:${fingerprint(email)}`]);
}

// A reset request: counted whether sent or not; true when it may be sent.
export async function resetRequested(tx: Tx, email: string, ip: string): Promise<boolean> {
  const v = await verdict(tx, [[`reset:${fingerprint(email)}`, LIMITS.reset.perAddress], [`reset-ip:${ip}`, LIMITS.reset.perCaller]], LIMITS.reset.minutes);
  await record(tx, [`reset:${fingerprint(email)}`, `reset-ip:${ip}`]);
  return v.ok;
}

// ---- for the pages: the server's session, and never a lock-out because the database is away ----

export async function withThrottle<T>(work: (tx: Tx) => Promise<T>, fallback: T): Promise<T> {
  if (!isErpDatabaseConfigured()) return fallback;
  try {
    return await asSystem("sign-in", work);
  } catch (error) {
    console.error("[auth throttle] skipped:", error instanceof Error ? error.message : error);
    return fallback;
  }
}
