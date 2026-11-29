// Each part's screenshots (scripts/docs/shots.mjs), in the order of the documentation (vanguard/one/docs/index.ts).
import { accounting } from "./accounting.mjs";
import { assets } from "./assets.mjs";
import { bank } from "./bank.mjs";
import { hr } from "./hr.mjs";
import { receipts } from "./receipts.mjs";
import { sales } from "./sales.mjs";
import { start } from "./start.mjs";
import { suppliers, taxes } from "./suppliers.mjs";
import { day, tasks, time } from "./work.mjs";

export const SCENARIOS = { start, day, tasks, time, sales, receipts, bank, suppliers, accounting, assets, hr, tax: taxes };
