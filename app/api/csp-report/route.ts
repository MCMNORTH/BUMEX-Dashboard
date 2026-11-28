import { NextResponse } from "next/server";

// What the Content-Security-Policy would have blocked (next.config.ts, reported only since 2026-11-28): one line per
// report in the server's logs, to check before the policy is enforced. Public (the browser sends it without a session);
// a report is read up to 8 KB and only its facts are kept, so the endpoint cannot be used to write much into the logs.
const LIMIT = 8 * 1024;

type Report = { "document-uri"?: string; "violated-directive"?: string; "effective-directive"?: string; "blocked-uri"?: string; "source-file"?: string; "line-number"?: number };

const clip = (v: unknown) => (typeof v === "string" ? v.slice(0, 200) : typeof v === "number" ? v : undefined);

export async function POST(request: Request) {
  const text = (await request.text()).slice(0, LIMIT);
  try {
    const body = JSON.parse(text) as { "csp-report"?: Report } | { body?: Report & { blockedURL?: string; effectiveDirective?: string; documentURL?: string } }[];
    const reports = Array.isArray(body) ? body.map((r) => r.body ?? {}) : [body["csp-report"] ?? {}];
    for (const r of reports.slice(0, 5)) {
      const x = r as Report & { blockedURL?: string; effectiveDirective?: string; documentURL?: string; sourceFile?: string; lineNumber?: number };
      console.warn("[csp]", JSON.stringify({
        page: clip(x["document-uri"] ?? x.documentURL),
        directive: clip(x["effective-directive"] ?? x["violated-directive"] ?? x.effectiveDirective),
        blocked: clip(x["blocked-uri"] ?? x.blockedURL),
        source: clip(x["source-file"] ?? x.sourceFile),
        line: clip(x["line-number"] ?? x.lineNumber),
      }));
    }
  } catch {
    // not a report: nothing to keep
  }
  return new NextResponse(null, { status: 204 });
}
