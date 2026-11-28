// The smoke test, before every deploy: the app built as production builds it, started on a throwaway PostgreSQL (the
// migrations run by a non-superuser owner, as on Cloud SQL; the app logs in as bumex_app) and Firebase's Auth and
// Storage emulators (env.mjs), then checked through its pages, routes and server actions (checks.mjs).
//
//   npm run smoke                  build, start, check, stop
//   npm run smoke -- --no-build    reuse the last build (nothing changed since)
//   npm run smoke -- --keep        leave everything running afterwards, to look around; then npm run smoke -- --stop
//   npm run smoke -- --screens     then every screen at a PC's, a tablet's and a phone's size (screens.mjs; --screens-only,
//                                  --sizes=pc,phone, --label=before, --strict, --theme=dark)
//
// Needs PostgreSQL 16 or later (initdb and pg_ctl on the PATH), the Firebase CLI and Google Chrome (CHROME=<path> for
// another). Works in <tmp>/bumex-smoke on a copy of the files git would commit: the repository's .env files are never
// read, and the app gets no variable but the smoke test's (no real database, account or e-mail is reached).
import { join } from "node:path";

import { runChecks } from "./checks.mjs";
import { base, startEnvironment, stopAll, work } from "./env.mjs";
import { runScreens } from "./screens.mjs";
import { report } from "./lib.mjs";
import { PASSWORD, people } from "./seed.mjs";

const args = process.argv.slice(2);
const started = Date.now();
const step = (what) => console.log(`\n▸ ${what}  (${Math.round((Date.now() - started) / 1000)} s)`);

if (args.includes("--stop")) {
  stopAll();
  console.log("Stopped.");
  process.exit(0);
}

const { check, failures, total } = report();
let keepRunning = false;
const interrupted = () => {
  stopAll();
  process.exit(130);
};
process.on("SIGINT", interrupted);
process.on("SIGTERM", interrupted);

try {
  const env = await startEnvironment({ rebuild: !args.includes("--no-build"), step });
  step("Checking");
  try {
    if (!args.includes("--screens-only")) await runChecks({ act: env.act, db: env.db, base, authPort: env.authPort, cookies: env.cookies, openBrowser: env.openBrowser, mail: env.mail, cronSecret: env.cronSecret, check });
    if (args.includes("--screens") || args.includes("--screens-only")) {
      const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
      step("Screens");
      await runScreens({
        openBrowser: env.openBrowser,
        cookies: env.cookies,
        check,
        dir: join(work, "screens", option("label") ?? "latest"),
        sizes: option("sizes")?.split(","),
        strict: args.includes("--strict"),
        theme: option("theme"),
      });
    }
  } finally {
    await env.close();
  }

  keepRunning = args.includes("--keep");
  if (keepRunning) {
    console.log(`\nStill running: ${base} (sign in as <name>@bumex.mr, password ${PASSWORD}: ${people.map(([l]) => l).join(", ")}).`);
    console.log("Stop it with: npm run smoke -- --stop");
  }
} catch (error) {
  check("the smoke test ran to its end", false, error instanceof Error ? error.message : String(error));
} finally {
  if (!keepRunning) stopAll();
}

const failed = failures();
console.log(`\n${total() - failed}/${total()} passed${failed ? ` — ${failed} FAILED (logs: ${work})` : ""}  (${Math.round((Date.now() - started) / 1000)} s)`);
process.exit(failed ? 1 : 0);
