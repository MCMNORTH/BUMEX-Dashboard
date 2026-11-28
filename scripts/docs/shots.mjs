// The documentation's screenshots (docs/user/shots/<lang>/<id>.webp, vanguard/one/Docs.tsx): the app built and started
// as the smoke test starts it (scripts/smoke/env.mjs: a throwaway database, Firebase's emulators, headless Chrome),
// a fictional office seeded (office.mjs), then each part's scenarios played once per language (scenarios/<part>.mjs).
//
//   npm run docs:shots                       every part, French and English (builds the app first)
//   npm run docs:shots -- --only=start       some parts only (their ids: scenarios/index.mjs)
//   npm run docs:shots -- --lang=en          one language
//   npm run docs:shots -- --shot=start-tour  the shots whose id starts so
//   npm run docs:shots -- --no-build         reuse the smoke test's last build (nothing in the app changed since)
//   npm run docs:shots -- --keep             leave it running afterwards (npm run smoke -- --stop)
//
// It shares the smoke test's ports and folder: never both at once. Re-run it after a change of the screens it shows.
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { repo, startEnvironment, stopAll, work } from "../smoke/env.mjs";
import { seedOffice } from "./office.mjs";
import { SCENARIOS } from "./scenarios/index.mjs";
import { helpers } from "./stage.mjs";

const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const langs = (option("lang") ?? "fr,en").split(",");
const parts = option("only")?.split(",") ?? Object.keys(SCENARIOS);
const only = option("shot");
const started = Date.now();
const step = (what) => console.log(`\n▸ ${what}  (${Math.round((Date.now() - started) / 1000)} s)`);
const VIEW = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844, mobile: true, touch: true };
const WIDE = { width: 1920, height: 1000 }; // the pages with wide tables or forms (the invoices, the receipts)

for (const p of parts) if (!SCENARIOS[p]) throw new Error(`no scenarios for ${p} (${Object.keys(SCENARIOS).join(", ")})`);

let keep = false;
let failed = 0;
let taken = 0;
let bytes = 0;
const stop = () => { stopAll(); process.exit(130); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

try {
  const env = await startEnvironment({ rebuild: !args.includes("--no-build"), step });
  try {
    step("The documentation's office (BUMEX Advisory)");
    await seedOffice(env);
    const tab = await env.openBrowser();
    try {
      await tab.viewport(VIEW.width, VIEW.height);
      for (const lang of langs) {
        const dir = join(repo, "docs", "user", "shots", lang);
        mkdirSync(dir, { recursive: true });
        for (const part of parts) {
          step(`${part} · ${lang}`);
          for (const shot of SCENARIOS[part]) {
            if (only && !shot.id.startsWith(only)) continue;
            const file = join(dir, `${shot.id}.webp`);
            try {
              const view = shot.view === "phone" ? PHONE : shot.view === "wide" ? WIDE : VIEW;
              await tab.viewport(view.width, view.height, view);
              const stage = helpers(tab, { lang, cookies: env.cookies, view, db: env.db });
              await stage.open(shot.who ?? "mohamed.cheikh", typeof shot.go === "function" ? await shot.go(stage) : shot.go, shot.ready, { bare: shot.bare });
              if (shot.act) await shot.act(stage);
              await stage.settle();
              const missing = shot.marks ? await stage.mark(typeof shot.marks === "function" ? shot.marks(stage) : shot.marks) : [];
              const clip = shot.clip ? await stage.region(typeof shot.clip === "function" ? shot.clip(stage) : shot.clip) : null;
              await tab.capture(file, { clip: clip ?? undefined });
              // the smoke's name for the administrator must not show in a picture (they are El Havedh Mohamed Saleh here)
              const oldName = await tab.evaluate("/Mohamed Cheikh|mohamed\\.cheikh/i.test(document.body.innerText)").catch(() => false);
              if (oldName) missing.push("the smoke's administrator name is on the page");
              const errors = tab.takeErrors();
              const size = statSync(file).size;
              bytes += size;
              taken += 1;
              const notes = [missing.length ? `mark not found: ${missing.join(", ")}` : "", errors.length ? `console: ${errors[0]}` : ""].filter(Boolean).join(" · ");
              if (missing.length) failed += 1;
              console.log(`${missing.length ? "WARN" : "ok  "}  ${shot.id}  ${Math.round(size / 1024)} KB${notes ? `  — ${notes}` : ""}`);
            } catch (error) {
              failed += 1;
              console.log(`FAIL  ${shot.id}  — ${error instanceof Error ? error.message : error}`);
            }
          }
        }
      }
    } finally {
      await tab.close();
    }
  } finally {
    await env.close();
  }
  keep = args.includes("--keep");
} catch (error) {
  failed += 1;
  console.error(`\nThe screenshots could not be taken: ${error instanceof Error ? error.stack : error}`);
} finally {
  if (!keep) stopAll();
}

console.log(`\n${taken} screenshot(s), ${Math.round(bytes / 1024)} KB${failed ? ` — ${failed} problem(s) (logs: ${work})` : ""}  (${Math.round((Date.now() - started) / 1000)} s)`);
process.exit(failed ? 1 : 0);
