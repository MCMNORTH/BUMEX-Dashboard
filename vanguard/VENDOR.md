# vanguard/ — BUMEX VANGUARD's interface, as delivered

Copied from the ERP team's `apps/web/src` (the same code as the static build `BUMEX VANGUARD.html`). Their `main.tsx`
is replaced by `components/vanguard/vanguard-app.tsx`; the page is `app/(app)/vanguard/page.tsx`. The engine is
`lib/erp/engine`, also as delivered; the screens import it as `@bumex/domain`, which is `lib/erp/vanguard/domain.ts`
(tsconfig `paths`): the engine, with each change it makes recorded for the server.

## Real data

`store.ts` is the adapter the ERP team planned to replace ("production replaces that adapter with the API over
PostgreSQL; the engine and the UI do not change"). Here:

- the page reads the state from PostgreSQL for the signed-in person (`lib/erp/vanguard/load.ts`, in their ERP session:
  row-level security, their role, entities and modules) and the store starts on it (`hydrate`);
- every `apply()` runs as before on the screen, and the engine calls it made are recorded (`record.ts`, with the ids
  they made); the server replays them with the same engine on the state it reads itself (`replay.ts`), writes the
  difference (`save.ts`, where the schema's guards check every row again) and answers with the database's state;
- entry numbers, hashes, chains and the history are the database's own; the integrity check is `erp.verify_chain`;
  document numbers (invoices, receipts, assets, archive boxes) follow the engine's counters, kept in the database;
- every room is connected: accounting in `save.ts`, the other modules through one description per table
  (`tables.ts`, read and written the same way); people and staff counts come from the people (`work.person`);
- one person, one role: Vanguard's (`erp.user_access`). A newcomer gets staff on their entity on their first visit
  (`lib/erp/roles.ts`; everyone else got theirs from their BUMEX One role when the data was copied); Settings ›
  Permissions changes it (`vanguard/one/Permissions.tsx`), for the administrators who are role modifiers only, with
  modules per entity and invitations; the engine's account commands are not replayed; an access that was removed is
  not given again;
- every 30 seconds (and on coming back to the page) the screen asks for the database's version (last audit row, plus
  the work's counter for people and mission members) and reads the state again when someone else changed it;
- the browser receives the rows of the person's modules and what those rooms read of the others
  (`lib/erp/vanguard/visible.ts`; pay only with the HR module; reports and consolidation see every module but pay),
  while the server replays on everything the person's entities hold (row-level security is by entity). Figures
  computed from rows not sent (floor signals, badges, report cards) count nothing.

Tasks are the tickets of the missions (`erp.task`, migration 0008; `lib/erp/vanguard/tickets.ts`): read into the engine's
tasks (bottom bar, floor signals, mission cards), created and moved in the Tasks room with the ticket actions (BUMEX
One's rules, workflows and notifications), on a list or on each mission's board; each ticket's page (comments,
sub-tasks, history) is in the Tasks room (`vanguard/one/Ticket.tsx`). The engine's own task changes are refused.

Clients have two sides: the relationship side is the group's client (`work.client`); the accounting side is the
customer account of each entity that bills it (`erp.customer.client_id`). The database keeps them in step: a customer
saved in Vanguard gets its client (same name, else a new one) and passes on its name, e-mail and tax id; a client edited
updates its customers'. The Clients room lists the clients and opens an account for one on the floor.

Missions are the ERP's engagements, every kind of project (`erp.engagement`, migration 0008): created and edited in the
Missions room (`vanguard/one/Missions.tsx`, `lib/erp/vanguard/mission-actions.ts`, `lib/projects/service.ts`), on the
floor they are created on; their board is their floor's (`work.floor_board`, migration 0014): the Tasks room's "Tableau" tab
(`vanguard/one/Board.tsx`), its statuses and rules the "Statuts et règles" tab (`vanguard/one/Workflow.tsx`); their page
(figures, tickets, milestones, team, notes, comments, history) is `vanguard/one/Mission.tsx`. The engine reads their progress
(→ the five stages), hours and members' initials from the database (`work.mission_*`), the same for everyone who sees
them; a mission's client becomes the ERP customer of its entity once the entity has its chart.

## Local changes

Each is marked `[bumex-one]` in the code, so a new delivery can be compared. `vanguard/one/` is ours: BUMEX One's
features rebuilt in Vanguard (linted, unlike the delivered files).

| File | Change | Why |
|---|---|---|
| `App.tsx`, `three/Scene.tsx`, `ui/Header.tsx`, `ui/panels/Settings.tsx` | `const emblem = emblemImage.src` (and `logo`) | Next imports images as objects, Vite as URLs |
| `three/Furniture.tsx` | `import type { JSX } from 'react'` | React 19 has no global `JSX` namespace |
| `three/Scene.tsx` | `useRef<OrbitControls>(undefined)` | React 19: `useRef` takes its initial value |
| `styles.css` (→ `vanguard.css`), `work.css`, `select.css`, `responsive.css`, `ui/Header.tsx`, `ui/Sidebar.tsx`, `ui/common.tsx`, `ui/fluent-icons.ts`, `store.ts`, `ui/panels/Settings.tsx`, `ui/panels/Other.tsx`, `ui/panels/Bank.tsx`, `ui/panels/Accounting.tsx`, `ui/panels/Clients.tsx`, `scripts/vanguard-css.mjs` | the Fluent redesign: Fluent 2's tokens with the BUMEX navy as the brand colour, light and dark (`lib/theme.ts`: `<html data-theme>`, the person's choice or the system's, in Settings, the account menu, the title bar and the phone's "Plus"), 2 px corners, compact controls; the title bar (a button folding the navigation, the theme), the rail as Fluent's nav drawer (open by default on a PC, the floor at its top); Fluent System Icons (MIT) in `Icon`; the delivered token names kept, so inline styles follow the theme | the UI looked generated; chosen from a local mock-up on 2026-11-19 |
| `ui/RackHud.tsx`, `ui/panels/Accounting.tsx`, `Archives.tsx`, `Clients.tsx`, `Suppliers.tsx`, `ui/common.tsx` (`DeleteDialog`) | every `confirm()` / `prompt()` is `vanguard/one/ask.tsx`'s Fluent dialog (`confirmAsk`, `textAsk`, `fieldsAsk`); the credit note's two prompts are one dialog with two fields; `ui/test/no-native-dialog.test.ts` fails if a browser dialog comes back (a new delivery: replace them the same way) | the browser's dialogs could not follow the Fluent redesign (asked on 2026-11-20) |
| `ui/common.tsx` (`DeleteDialog`), `ui/Header.tsx` | the deletion's dialog is drawn with `vanguard/one/modal.ts` (`useModal`), as every dialog: Escape cancels it, Tab stays in it, the focus goes back to the button; the header hears no key while a dialog is open (`modalOpen()`), so Escape no longer closes the room behind a dialog | Escape closed the room under the deletion's dialog, which stayed open; Tab left it for the page behind (2026-11-20) |
| `App.tsx` (`SceneFallback`) | while the 3D engine loads, the scene's place is a skeleton under Fluent's shimmer (`vanguard/one/skeleton.tsx`, `work.css` `.sk-scene`) with what is loading, instead of the loading bar | every loading place became a skeleton (asked on 2026-11-20) |
| `App.tsx` | `<TicketMenuHost />` beside `<AskHost />`: a right click on a ticket, wherever it is shown, opens its menu (`vanguard/one/TicketMenu.tsx`, `work.css` `.tk-ctx`) | a ticket's options on a right click (asked on 2026-11-22) |
| `store.ts`, `ui/panels/*.tsx` (every room's header), `ui/fluent-icons.ts`, `work.css`, `responsive.css` | the state is kept up to date with `sync()` (`lib/erp/vanguard/run.ts` `syncVanguard`: nothing, the tickets alone, or the whole state, from the marks `{ audit, seq }` the store keeps) instead of reading it whole after each ticket change and on each version change; `hydrateWork` and `patchTask` (a moved card shown at once, undone if refused); every room's header ends with ↻ (`vanguard/one/PageRefresh.tsx`), drawn with a `refresh` icon added in the Fluent style | fewer reads, cached pages and a manual refresh (asked on 2026-11-22) |
| `ui/common.tsx` (`StatusChip`), `ui/panels/Accounting.tsx`, `Suppliers.tsx`, `Other.tsx`, `Bank.tsx`, `Assets.tsx`, `Hr.tsx`, `Settings.tsx`, `ui/Header.tsx`, `i18n.ts` (`arc_on_rack`) | a status chip in the person's language (`STATUS_EN`); labels and chips that stand alone start with a capital; the fiscal year's field shows the chosen year, or « Aucun exercice » when there is none (`vanguard/one/fiscal-years.ts`) | codes and lower-case labels were shown as stored, the fiscal year's field was blank (2026-11-20) |
| `ui/panels/*.tsx` (Accounting, Bank, Clients, Suppliers, Tax, Assets, Planning, Hr, Reports, Settings, Other, Archives, Tasks), `ui/Hud.tsx`, `ui/Header.tsx`, `ui/Sidebar.tsx`, `ui/CommandBar.tsx`, `ui/RackHud.tsx`, `ui/common.tsx`, `three/Scene.tsx`, `three/Floor.tsx`, `store.ts` | every visible text in French and English (`say()`/`useSay()`/`sayNow()`, vanguard/one/say.ts, a `[bumex-one] bilingual` line at the top of each file); the engine's refusals in English through `vanguard/one/engine-messages.ts` (`apply()` and the server's refusals in store.ts); the floor lamps read T R E J in English. Kept French: text written into records (entry labels, deletion requests), Excel/CSV export and import headers, the 3D scene's textures | the finance screens stayed French when English was chosen (asked on 2026-11-21) |
| `ui/panels/Clients.tsx`, `Bank.tsx`, `Accounting.tsx`, `Suppliers.tsx`, `Assets.tsx` | Clients › Encaissements is `vanguard/one/Lettering.tsx` (a receipt over several invoices, lettered later, unlettered, the small differences the administrator decides), the client's card lists its receipts not lettered; Rapprochement: a « Rapprochées » list with « Dérapprocher… », a line to process can be deleted, a transfer between two currencies opens the form (`one/BankAssign.tsx`, « Virement interne »); Journaux · tiers: `one/AccountingRules.tsx` (management rules, the four accounts); the last empty fiscal year deleted by the administrator; an account that cannot be deleted says why; Approuver says why it is refused; an asset category « non amortissable » | Sidaty's corrections (2026-11-23) |
| `ui/common.tsx` (`Lamp`: `title`), `ui/Sidebar.tsx`, `ui/Hud.tsx`, `ui/panels/Other.tsx` | a floor's four lamps are `vanguard/one/FloorLamps.tsx`: on hover, each says what it measures and the floor's figure; each is shown only to whoever may open its room on that floor (T bank, C/R clients, M/E missions, É/J accounting) | the lamps said nothing of what they are, and showed to everyone who saw the floor (2026-11-24) |
| `ui/Sidebar.tsx`, `ui/Rooms.tsx`, `i18n.ts`, `store.ts` | a "Temps" room in the rail (`vanguard/one/Time.tsx`: BUMEX One's timesheet, mine and the team's review) and an "inbox" room for the notifications (`vanguard/one/Inbox.tsx`, opened from the bell); the rail no longer carries BUMEX One's menu: every one of its pages is a room or a tab now | BUMEX One's pages rebuilt in Vanguard (choice of 2026-10-25) |
| `ui/panels/Other.tsx` | the Missions tab is the mission list (`vanguard/one/MissionList.tsx`: cards by status or a table, search and filters, "Nouvelle mission" in a dialog, `vanguard/one/Missions.tsx`) instead of the board of desks by stage; the work in progress to invoice and the finished files with their archive moved to a "Facturation" tab (2026-10-28) | missions are BUMEX One's projects, managed here; the stage desks were computed from progress and hid the names |
| `ui/panels/Clients.tsx` | the Relations list (BUMEX One's clients) under the customer accounts (`vanguard/one/Clients.tsx`) | one client, two sides |
| `ui/Sidebar.tsx`, `ui/Rooms.tsx`, `i18n.ts`, `store.ts` | a "My day" room (`vanguard/one/MyDay.tsx`): BUMEX One's overview for the person, opened from the rail over the building | the building is the home, "My day" its panel |
| `ui/panels/Reports.tsx` | a second part, BUMEX One's activity reports (`vanguard/one/ActivityReports.tsx`), opened directly with the tab `activity` | one Reports room, both kinds |
| `ui/panels/Other.tsx` | a "Semaine" tab in the Missions room: the floor's tickets day by day, late, undated, each person's load, drag to reschedule (`vanguard/one/Week.tsx`) | BUMEX One's Planning page moved here |
| `ui/panels/Hr.tsx` | a "Personnes" tab: BUMEX One's team with Vanguard roles, load and HR record (`vanguard/one/People.tsx`); without the HR module it is the room's only tab, and the room opens to everyone who sees the floor (`canOpenRoom` in `lib/erp/vanguard/domain.ts`) | BUMEX One's Team page moved here |
| `ui/panels/Settings.tsx` | the History tab is `vanguard/one/History.tsx`: the audit log and BUMEX One's activity log in one timeline | BUMEX One's Activity page moved here |
| `ui/Header.tsx` | the search also lists BUMEX One's records (`vanguard/one/search.ts`); room at the right for the bell and the account menu | one search for everything; BUMEX One's controls in Vanguard's header |
| `ui/Rooms.tsx` | the Tasks room is `vanguard/one/Tasks.tsx` (BUMEX One's tickets) instead of `ui/panels/Tasks.tsx` | the tasks are BUMEX One's tickets |
| `ui/CommandBar.tsx` | a task with no due date shows "—" | tickets may have no due date |
| `store.ts` | state from the server (`hydrate`), `apply()` recorded and sent, no browser storage of the state, no demo sign-in or reset (reset reloads) | real data |
| `ui/panels/Settings.tsx`, `i18n.ts` | no demo sign-in; "reload the data" instead of "reset the demo"; the data note | real data |
| `lib/erp/engine/core.ts` | `nextId` takes its ids from `withIdSource` when one is set | the browser makes UUIDs, the server replays them |
| `lib/erp/engine/core.ts`, `types.ts` | `Session.entityModules` (a person's rooms where an entity's differ) read by `canOpenRoom`, and by `canUseModule` as "on one entity"; `Session.managesAccess` | modules per entity, the role modifiers (0009) |
| `lib/erp/engine/types.ts` | `AuditRow.logId` (the database's `erp.audit_log.id`) | a ticket change's new history rows are put in the state after the others (`lib/erp/vanguard/work-merge.ts`, 2026-11-22) |
| `lib/erp/engine/sales.ts`, `bank.ts`, `purchases.ts`, `security.ts`, `assets.ts`, `chart.ts`, `ledger.ts`, `fx.ts`, `seed.ts`, `types.ts` | a line without WHT bears none (never the header's); `recordPayment` takes `allocations`, `letterPayment` / `unletterAllocation`, `settlementCandidates` and the administrator's `settleInvoiceDifference` / `settleOverpayment` / `keepDifferenceOpen`; `bookTransfer` follows the line's sign, takes the other side's real amount, two currencies through `TRANSFER_TRANSIT`; `unmatchStatementLine`, `statementBalanceAt`; `bank_transaction` and `fiscal_year` deletions, a direct deletion kept with its reason; `Entity.preparerMayApprove` / `settlementTolerance`, `setAccountingOptions`, `setAccountMapping`; `AssetCategory.nonDepreciable`; `DraftLineInput.debit` / `credit` (functional amounts given) | Sidaty's corrections (2026-11-23), migration 0021 |
| `lib/erp/engine/ledger.ts`, `seed.ts` | `createDraft` / `updateDraft` settle a draft first (`settleDraft`): no currency is the entity's at 1, and then a line given by `debit` / `credit` alone has them as its amounts in currency; another currency without its rate, a negative or non-numeric amount, a debit and a credit on one line are refused in words; the demo's opening entry books a loss carried forward as a debit | a manual entry without its currency was shown « enregistré », then refused by the database with no reason (Sidaty's ticket, 2026-11-26) |
| every screen with a dropdown (`ui/panels/*`, `ui/Header.tsx`, `one/*`) | every `<select>` is `ui/Select.tsx`'s `<Select>` (same props, `<option>` children, `e.target.value`), every `<datalist>` its `<Suggest>`; long lists carry `recent="…"`; the search is `ui/select-search.ts`, the look `vanguard/select.css` (styles.css untouched). `ui/test/no-native-select.test.ts` fails if a browser dropdown comes back (a new delivery: replace them the same way) | modern dropdowns with a smart search, everywhere (asked on 2026-10-27) |
| `lib/erp/engine/types.ts`, `signals.ts` | `Entity.isTest`; `groupFigures` leaves the test floor out | the test floor, BUMEX Testing (0011) |
| `three/plan.ts`, `three/Scene.tsx`, `ui/Sidebar.tsx`, `ui/Hud.tsx` | the test floor is a basement (`floorIndex` −1, `floorY` below the plaza), drawn alone when one goes down there, not part of the tower; numbered −1 | the test floor (0011) |
| `ui/Rooms.tsx` | a banner on every room of the test floor; "sous-sol · test" in the flat view's list | the test floor (0011) |
| `store.ts`, `ui/Header.tsx`, `lib/erp/engine/types.ts` | the building in 3D only with `Session.view3d` (`ui.scene3d`, read by `hydrate`): without it the app opens flat, with no Building/Flat switch and no "Flat" in the breadcrumb; with it, on the building as before | the 3D building is an option of the permissions page, off by default (0010, asked on 2026-10-27) |
| `ui/panels/Accounting.tsx` | an entity with no chart yet opens on its chart, the entry form waits for it | real entities start without a chart (the demo had all eight set up) |
| `ui/Rooms.tsx` | the flat view opens the first room the person may open (missions otherwise) | it opened Accounting for everyone |
| `ui/panels/Other.tsx` | "Calendrier" and "Jalons" tabs (`vanguard/one/Calendar.tsx`, `vanguard/one/Milestones.tsx`); a mission's page (`mission:<project>` tab, `vanguard/one/Mission.tsx`, with its board's rules, `vanguard/one/Workflow.tsx`) | BUMEX One's Calendar, Roadmap and project pages |
| `ui/panels/Clients.tsx` | a "Contrats" tab (`vanguard/one/Contracts.tsx`); a client's page (`client:<id>`, `vanguard/one/ClientPage.tsx`) and a contract's (`contract:<id>`) | BUMEX One's Contracts and client pages |
| `ui/panels/Archives.tsx`, `ui/Rooms.tsx` | two parts: the boxes, as delivered, and BUMEX One's documents (`vanguard/one/Documents.tsx`) | BUMEX One's Documents page |
| `ui/panels/Reports.tsx` | a third part, "Archives financières" (`vanguard/one/FinanceArchive.tsx`): BUMEX One's finance records, read-only | the books are the ERP's |
| `ui/panels/Hr.tsx` | a person's page on the People tab (`person:<id>`, `vanguard/one/Person.tsx`) | BUMEX One's team member page |
| `ui/panels/Settings.tsx` | a "Mon compte" tab (`vanguard/one/Account.tsx`: profile, preferences, password); the accounts tab is the Permissions tab (`vanguard/one/Permissions.tsx`: everyone, with or without access, their role, entities and modules per entity, invitations), for the role modifiers only; the demo sign-in, account form and status buttons are gone | BUMEX One's account pages and Users page, merged; access managed by the role modifiers |
| `ui/Rooms.tsx` | My day passes its tab on (its "Mon travail" tab is BUMEX One's My Work, `vanguard/one/MyWork.tsx`) | My Work merged into My day |
| `ui/Rooms.tsx` | the "Mon travail" room gets the floor and its tab (`board`, `list`, `ticket:<id>`): `vanguard/one/MyWork.tsx`, redrawn on 2026-10-29 on the Tasks room's own board, list and toolbar (`Board.tsx`, `TicketList.tsx`, `WorkToolbar.tsx`) | My work's board is the Tasks board |
| `ui/Rooms.tsx` | the flat view has no entity list beside the page: the floor is chosen from the rail | the list repeated the rail's floors |
| `ui/Header.tsx` | no user chip: the person's menu (`components/layout/account-menu.tsx`) carries their panels, settings, permissions, language and sign out | two profile buttons side by side |
| `ui/Sidebar.tsx`, `styles.css`, `ui/Rooms.tsx`, `i18n.ts`, `store.ts` | the rail groups the person's work (My day, "Mon travail", Tasks, Time, Archives) apart from the modules (Reports with them), is compact (32 px items, 52 px wide) and names its groups when open; "Mon travail" is a room of its own (`vanguard/one/MyWork.tsx`), out of My day's tabs | asked on 2026-10-27 |
| `ui/Select.tsx` | an option may carry a hint on the right (`data-hint`, coloured by `data-tone`): a person's load in the pickers | the load where people are picked (2026-10-27) |
| `ui/Header.tsx` | the search finds a ticket by its key too (AUD-142), shown before its title | the tickets' keys (0012) |
| `ui/Rooms.tsx`, `ui/Sidebar.tsx`, `i18n.ts`, `store.ts` | a room `overview` (`vanguard/one/Overview.tsx`): the floor at a glance; flat mode opens on it and the rail's "Vue d'ensemble" opens it there (the tower in 3D); a person opens on their page (`overview` tab `person:<id>`) | the floor's overview (2026-10-28) |
| `store.ts`, `App.tsx`, `ui/Rooms.tsx`, `ui/Header.tsx`, `lib/erp/engine/types.ts` | entering or leaving the test floor, from wherever the floor is chosen, switches the session's mode (`Session.testMode`, the cookie `bumex-floor-mode`, 0013): the state is read again under an overlay; the floor's banner says "Mode test" on every room, with a way out; the header search keeps to the mode's floors | the test floor sealed (2026-10-28) |
| `ui/Rooms.tsx`, `ui/Sidebar.tsx`, `i18n.ts`, `store.ts` | a room `docs` (`vanguard/one/Docs.tsx`): the user documentation, its item at the bottom of the rail beside the settings (and in the phone's "Plus"), kept when the floor changes | the documentation asked on 2026-11-28 |
| `ui/panels/Bank.tsx` | the Reconciliation's hint for a line in suspense says where it goes (the suspense account, to reclassify) instead of the building's façade | the 3D building retired on 2026-11-28 |
| `ui/panels/Accounting.tsx` | Saisie: an account that requires an engagement offers it in Dimension, a draft's other dimensions survive an edit, the rate comes from the table at the date (empty and required when there is none, never 1 by default; it follows the date until typed), no crash without a misc journal; Journals: a reversal is asked with `fromJournals` (the engine refuses an invoice's, a lettering's or a bank line's entry: their module corrects them) and warns for the other modules' entries, who posted it is a name at local time; Clôture: an entity without a fiscal year gets the current one | the accounting fixes asked on 2026-11-28 |
| `lib/erp/engine/assets.ts`, `hr.ts`, `purchases.ts`, `tax.ts`, `chart.ts`, `ledger.ts`, `types.ts`; `ui/panels/Assets.tsx`, `Hr.tsx`, `Suppliers.tsx`, `Tax.tsx`, `Clients.tsx` | migration 0023: an asset is disposed of or scrapped with its entry (`disposeAsset`: the year's depreciation to the date, the asset out, the price, the gain or loss) and the disposal cancelled (`cancelDisposal`), the status no longer says "Cédé" by hand; a year's depreciation (`cancelDepreciation`) and a month's payroll (`cancelPayroll`) are cancelled and posted again, the Journals tab sends there; employee numbers follow the highest, a leave date to come keeps the person active and paid to then; the HR record's sheet only with the HR module; the supplier invoice's rate is never 1 by default, its preparer is named, its approval thresholds are the floor's (`approvalThresholds`, Règles de gestion) and who may approve may reject; a VAT rule can be emptied; rates show without a binary tail | the documentation's findings, fixed on 2026-11-29 |
| `lib/erp/engine/sales.ts`, `seed.ts`; `ui/panels/Clients.tsx` | reminders: the level follows the days overdue (15 / 45 / 90), "Envoyer par e-mail" records the reminder and opens the person's mail app with the message ready (`vanguard/one/dunning-mail.ts`), "Noter comme envoyée" records one made otherwise, no claim of levels per entity; credit notes: on chosen lines, for an amount, dated, with a reason, capped at what is left to credit, the excess over the balance due unlettered back to the customer, an "Avoirs" tab (`vanguard/one/CreditNotes.tsx`); a customer deactivated and reactivated (no new invoice for it); the WHT tab's base in the floor's currency beside the invoice's currency, the aging totals in the floor's currency; a draft's preview has no public link; a client's or a contract's page closes when the tab is cleared (Back, Esc) | the documentation's findings of batch 2, fixed on 2026-11-29 |
| `ui/Header.tsx`, `ui/Sidebar.tsx`, `ui/panels/Other.tsx` | Esc goes back one level from a detail page (a ticket, a mission's page) instead of closing the room, and does nothing while typing; "Mon travail" is hidden for shareholders; a mission's page closes when the tab is cleared | the documentation's findings of batch 6, fixed on 2026-11-29 |
| `lib/erp/engine/bank.ts`, `loans.ts`, `purchases.ts`; `ui/panels/Bank.tsx`, `ui/panels/Suppliers.tsx` | every one-click posting of the reconciliation (and a loan instalment) asks first, showing the entry the engine would post (`vanguard/one/BankConfirm.ts`); the "same amount" proposal takes the client the line names, else lets the person choose; a statement line matches a supplier payment or a loan instalment already posted (`matchToSupplierPayment`, `matchToLoanPayment`), assigning it again is refused, unmatching keeps the payment; the statement import reads a file, checks a closing balance and reports the lines left out; the cash threshold is changed on the accounts tab (`setCashThreshold`, 0025) | the documentation's findings of batch 3, fixed on 2026-11-29 |

`styles.css` is theirs; `vanguard.css` is generated from it by `node scripts/vanguard-css.mjs` (every rule scoped to
the `.vanguard` container, keyframes prefixed, BUMEX One's base reset undone inside it). Re-run it after a new
delivery of `styles.css`.

## The app

BUMEX Vanguard is the app (`app/(app)/layout.tsx` → `components/vanguard/vanguard-shell.tsx`, the page `/vanguard`).
BUMEX One was retired on 2026-10-25: every one of its pages was rebuilt as a room, a tab or a record's page here
(`vanguard/one/`), its old addresses lead to them (`next.config.ts`, e.g. `/tickets/<id>` → the Tasks room on that
ticket), and only its server code stays (its actions under `app/(app)/*/actions.ts`, its services in `lib/`), which the
rooms call. `/vanguard?room=…&tab=…` opens a room; a tab may name a record (`ticket:<id>`, `mission:<project>`,
`client:<id>`, `contract:<id>`, `person:<id>`). Two of BUMEX One's controls sit in Vanguard's header (the
notifications' bell, the account menu, `.bumex-page`, which Vanguard's stylesheet leaves out). The palette, surfaces
and type of the whole app are Vanguard's (`app/globals.css`). Someone without Vanguard access (removed by an
administrator) sees a "no access" page (`components/vanguard/no-access.tsx`).

**The 3D building was retired on 2026-11-28** (asked by the user: no longer needed). `three/` (the scene, the tower,
the floors, the archive rack), `ui/Hud.tsx`, `ui/RackHud.tsx`, `ui/CommandBar.tsx`, the Sheet over the scene
(`ui/Rooms.tsx`), the Tower/Flat switch (`ui/Header.tsx`), the 3D quality settings (`ui/panels/Settings.tsx`) and the
3D paths of `store.ts`, `ui/Sidebar.tsx`, `ui/panels/Archives.tsx`, `Reports.tsx`, `Tasks.tsx`, `Other.tsx` are gone, with
the packages `three`, `@react-three/*` and `postprocessing`. The flat pages are the app. What only the 3D screens
showed moved to the Overview page (`one/Overview.tsx`): the alerts (`one/alert-text.ts`), the floor's revenue, result,
receivables, payables and staff present; `worstSignal` lives in `one/FloorLamps.tsx`. The rows above that name
`three/` files describe what was done to them then. The last version with the building is the git tag
`vault/3d-building`.

Libraries: React 19 / Next 16 here; `zustand` 5 as theirs; `xlsx` 0.20.3 from SheetJS (the npm 0.18.5 has known
vulnerabilities).
