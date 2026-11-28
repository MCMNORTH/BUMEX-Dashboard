import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { NextResponse } from "next/server";

import { getCurrentSessionUser } from "@/lib/auth/session-user";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// The user documentation (vanguard/one/Docs.tsx, asked on 2026-11-28): docs/user/<lang>/<part>/<slug>.md and its
// screenshots docs/user/shots/<lang>/<id>.webp, to signed-in people only (they show the app's screens). Only those two
// shapes of path are read, so nothing else of the server's files can be asked for. The files are part of the build
// (next.config.ts, outputFileTracingIncludes).
const ARTICLE = /^(fr|en)\/[a-z0-9-]+\/[a-z0-9-]+\.md$/;
const SHOT = /^shots\/(fr|en)\/[a-z0-9-]+\.webp$/;

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!(await getCurrentSessionUser())) return new NextResponse("Unauthorized", { status: 401 });
  const path = (await params).path.join("/");
  const type = ARTICLE.test(path) ? "text/markdown; charset=utf-8" : SHOT.test(path) ? "image/webp" : null;
  if (!type) return new NextResponse("Not found", { status: 404 });
  try {
    const body = await readFile(join(process.cwd(), "docs", "user", path));
    // a deploy changes them: kept an hour in the person's browser only
    return new NextResponse(new Uint8Array(body), { headers: { "content-type": type, "cache-control": "private, max-age=3600" } });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
