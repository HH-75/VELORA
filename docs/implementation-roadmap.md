# LifyTrack Implementation Roadmap

This roadmap records implementation of the approved seven-destination target in [specificatie.md](specificatie.md), [ADR 0007](beslissingen/0007-seven-page-application-scope.md), [ADR 0008](beslissingen/0008-combined-finances-and-budgets.md), [ADR 0012](beslissingen/0012-mini-games-memory-game.md), and [ADR 0013](beslissingen/0013-reaction-challenge-and-daily-puzzle.md) while preserving the current vanilla JavaScript architecture and local data.

## Existing foundations to preserve

- Seven implemented destinations: Dashboard, Tasks & Planning, Notes, combined Finances and Budgets, Goals, Mini Games, and Settings. Productivity pages share application state/save callbacks; Mini Games records use a separate validated localStorage key.
- Tasks, append-only completion/reopening history, recurrence expansion, and local date helpers: `js/domain/tasks.js`, `js/domain/dates.js`.
- Notes CRUD and transaction CRUD with integer cents: `js/domain/notes.js`, `js/domain/finances.js`.
- Shared calendar-event derivation and Dashboard/Tasks planning: `js/domain/calendar.js`, `js/domain/appointments.js`.
- Dashboard summaries, weekly productivity, monthly finance calculations, and goal progress: `js/domain/dashboard.js`, `js/domain/statistics.js`, `js/domain/goals.js`.
- Existing appointment, budget, goal, preference, and sample-data records: `js/storage.js`, `js/data/sampleData.js`.
- Node's built-in test suite and existing no-build setup.

Budgets are implemented inside Finances; their records remain in the existing `budgets` collection. Calendar and Statistics are not standalone destinations; retain shared scheduling and calculations in the relevant sections.

## Dependencies between sections

1. Navigation, settings, validated state, and migration are prerequisites for adding sections safely.
2. Tasks & Planning depends on task occurrence rules and appointment records. Scheduled task entries must derive from tasks.
3. Budget progress in Finances depends on transaction dates, categories, and expense calculations.
4. Cross-section summaries depend on stable task history, finance, budget, and goal semantics.
5. Dashboard summaries follow the source-section behavior so they do not invent or duplicate data.

## Phase 0 — Confirm the target and interaction contracts

**Grouped work:** Treat this approved specification and ADR 0007 as the scope baseline. Before implementation, agree on the navigation behavior, mobile menu interaction, record fields, import replacement behavior, and acceptance criteria for each phase. Record any later scope changes in a new decision record rather than silently expanding this plan.

**Tests and verification:**

- Review every acceptance criterion against a section and a planned automated or manual check.
- Review the migration mapping against representative v1 sample and user-edited data.
- No application code changes in this phase.

## Phase 1 — Shared shell, navigation, settings, and safe migration

**Status:** Complete. The shared route shell, Settings page, and v1-to-v2 migration are implemented and covered by the existing automated suite.

**Grouped work:** Keep the seven route definitions and accessible desktop/mobile navigation. Keep the existing page-rendering and shared save-callback pattern. Implement settings for date/time display, planning week start, and content density. Add versioned state validation and migration for v1 records, plus validated JSON export/import and confirmed clear-data behavior. Preserve the existing dark navy/purple visual identity.

**Tests and verification:**

- Route tests cover all seven routes, unknown-route fallback, removed standalone routes and Budget route, direct hash navigation, and active navigation.
- Settings tests cover defaults, valid options, persistence, and Monday–Sunday productivity independence.
- Automated Settings persistence coverage verifies that changing preferences preserves task, note, and transaction records. Final manual checks must verify import/export/clear feedback and settings controls at mobile and desktop widths.
- Migration tests cover every existing collection and sample flag, legacy budgets/goals, old task IDs and events, malformed input, and failed writes without destroying the readable v1 value.
- Import/export tests cover valid round trips, malformed/unsupported files, validation failures, and explicit replacement semantics.
- Keyboard tests cover navigation disclosure, route selection, focus visibility, and Settings controls.

## Phase 2 — Tasks & Planning and shared calendar activity

**Status:** Tasks & Planning is implemented with task and appointment CRUD, recurrence, and day/week/month views. The standalone Calendar page has been removed under ADR 0007. Shared appointment data and derived activity remain visible in Dashboard and Tasks planning.

**Grouped work:** Improve task create/edit/list flows with priority and recurrence controls using the existing domain support. Provide day, week, and month planning, date navigation, and chronological task/appointment activity. Render task occurrences from task source records and appointments from their existing collection; provide validated appointment create/edit/delete controls using the shared appointment domain. Support the planning week-start preference without changing productivity's fixed Monday–Sunday definition.

**Tests and verification:**

- Task CRUD, blank title, invalid date/time, priority, recurrence, and edit behavior.
- Completion/reopening history remains append-only and shared between Tasks & Planning and Dashboard.
- Daily/weekly/monthly recurrence boundaries, month-end clamping, local date handling, and daylight-saving transitions.
- Shared calendar event derivation preserves task/appointment coexistence, appointment records, and empty states.
- Appointment create/edit/delete actions preserve unrelated and real appointment records; retired sample appointment cleanup is precise and persists without reseeding.
- Keyboard and responsive checks for day/week/month planning views and task interactions.

## Phase 3 — Notes and finding saved information

**Status:** Implemented. Notes support folder management, safe Markdown formatting/checklists, pinning, search, list/grid views, and validated persistence while retaining legacy plain-text records.

**Grouped work:** Keep note records and bodies as source text; add folder CRUD, pinning, title/body search, list/grid browsing, and safe formatted previews/editor tools. Deleting folders leaves notes intact and unfiled. Do not add attachments, collaboration, or synchronization.

**Tests and verification:**

- Note create/read/update/delete, folder CRUD and safe folder deletion, blank title/body, pin state, persistence, and no-results cases.
- Search matching and clearing do not alter or duplicate stored notes; list/grid and folder filters keep stable source records.
- Markdown and checklist content remains stored as plain text; formatted previews use safe DOM construction and links accept only HTTP(S)/mailto protocols.
- Existing v2 notes without folder/pin metadata remain valid and unmodified until explicitly edited.
- Keyboard operation, labels/errors, and small-screen note browsing.

## Phase 4 — Finances and budgets

**Status:** Complete. Transactions and overall/category monthly budgets share the Financiën destination. Budget and chart values derive from the existing transaction and budget collections; no storage schema change or migration was required.

**Grouped work:** Preserve integer-cent transactions and categories; provide transaction period/type/category filters and clearly labelled monthly/all-time totals. Provide overall and category-specific monthly budget CRUD. Derive budget spending from matching expense transactions; never persist running totals.

**Tests and verification:**

- Transaction CRUD, invalid description/category/date/type/amount, one-cent values, and integer-cent persistence.
- Monthly and all-time calculations at month/year boundaries and with empty collections.
- Overall/category budgets include only matching expenses and handle exact limit, under-budget, and overspending cases.
- Existing storage tests continue to validate transaction and overall monthly budget records without a migration.
- Mobile forms, filters, budget states, and accessible summaries.

## Phase 5 — Goals and integrated summaries

**Status:** Complete. Goals provides create, edit, delete, category filters, search, progress tracking, deadlines, status, and responsive forms. Euro-denominated goals support deposits and withdrawals with optional descriptions and persistent per-goal transaction history; balances use integer cents for these operations, and completed goals return to in-progress when a withdrawal takes them below target. Integrated summaries use the shared source data.

**Grouped work:** Add goal CRUD with explicit user-updated values, optional unit/date, zero-target handling, and capped progress. Keep useful derived information in the relevant sections: weekly task productivity and scheduled activity in Dashboard/Tasks & Planning, finance and budget summaries in Finances, and current goal progress in Goals. Integrate source data into Dashboard with useful links and honest empty states; do not add a standalone Statistics page.

**Tests and verification:**

- Goal CRUD and validation, negative values, zero targets, optional fields, and progress above target.
- Savings deposits and withdrawals validate positive integer cents, reject overdrafts, update progress, retain transaction history across reloads, and preserve legacy goals without history.
- Productivity distinct-occurrence counting, same-week completion/due rule, Monday–Sunday boundaries, repeated events, and no-due state.
- Monthly finance and budget summaries derive from transaction/budget records and handle empty periods.
- Dashboard summaries update after source-record changes and do not persist or fabricate derived totals.
- Accessibility and responsive checks for charts/visual summaries; provide a text equivalent for non-text visualizations.

## Approved scope addition — Mini Games

**Status:** Implemented. The overview offers three playable games: Brain Break – Memory Game, Reaction Challenge, and Daily Puzzle.

**Grouped work:** Keep the dedicated Mini Games route and overview cards separate from productivity pages and state. Preserve the twelve-card/six-pair memory game and its `lifytrack.memoryGame.v1` records. Add a five-attempt reaction-time session with randomized waits, false-start penalties, and validated best/average statistics under `lifytrack.reactionChallenge.v1`. Add a deterministic local-date daily puzzle with a finite 27-puzzle rotation, answers, two hints, solution reveal, persisted progress, unique daily completion, and derived streak statistics under `lifytrack.dailyPuzzle.v1`; preserve progress and history from the previous nine-puzzle rotation and retry failed writes without claiming they were saved. Settings exports a versioned complete backup with validated records from all three game keys, continues to import productivity-only backups without changing game records, and clears all game records only after explicit confirmation.

**Tests and verification:**

- Route table and sidebar cover Mini Games and preserve unknown-route fallback.
- Game logic covers shuffled pairs, matching, mismatch reset, completed progress, and invalid flips.
- A new round resets board state; completed results update and persist personal best, attempts, and elapsed-time statistics.
- Reaction logic covers bounded randomized delays, false starts, duplicate/invalid clicks, five-attempt session completion, average/best calculations, and record persistence.
- Daily puzzle tests cover deterministic selection, local date keys, all answer entries, hints, completion/give-up, persisted progress, unique completion, current/longest streaks, and malformed records.
- Daily puzzle regression tests cover all 27 selections before the finite rotation repeats, compatibility with the former nine-puzzle mapping, failed writes, and successful retry.
- Backup tests cover all game records in the versioned export, validation of each game type before mutation, legacy productivity-only imports, and preservation of existing records on invalid or failed imports.
- Malformed or invalid game records are rejected without modifying their key or application storage; Settings cleanup targets each separate game key.
- The overview exposes all three playable game cards and shows only saved, data-derived statistics.
- Verify responsive desktop/tablet/mobile layout, keyboard operation, focus, reduced-motion behavior, and complete-round feedback.

## Phase 6 — Integrated quality and release readiness

**Grouped work:** Complete cross-section regression testing, visual consistency, responsive and accessibility fixes, storage failure flows, documentation accuracy, and manual verification. Keep implementation, README, specification, and roadmap status synchronized.

**Tests and verification:**

- Run `node --test tests/*.test.js`, JavaScript syntax checks, and `git diff --check`; confirm there are exactly seven routes, budgets are reachable inside Financiën, and no standalone Calendar/Statistics navigation exists.
- Verify user-controlled text is displayed safely in every section and import/export flow.
- Test browser storage unavailable/quota errors and confirm data remains intact after failed operations.
- Manually test essential flows in current Chrome and Firefox and on a real phone; record results.
- Review navigation, keyboard-only use, focus, contrast, desktop/tablet/mobile layouts, and long-content behavior.
- Inspect the final diff and Git status; do not claim checks that were not performed.

## Main delivery risks

- **Scope growth:** Keep the approved seven-destination structure and defer features that do not satisfy a defined acceptance criterion. Additional mini games require a separate approval.
- **Migration/data loss:** A storage schema change can affect every section. Complete and test migration before exposing new write paths.
- **Planning/recurrence complexity:** Local dates, month-end recurrence, and daylight-saving changes need explicit tests.
- **Category ambiguity:** Existing transaction categories are free text. Category-budget matching uses the stored category string exactly; changes to category normalization require a separate decision and tests.
- **localStorage limits:** It is synchronous, local to one browser, and can be unavailable or full. Export/import improves portability but is not cloud backup.
- **Summary correctness:** Derived productivity, finance, budget, and goal summaries must use source records and must not imply historical goal data that was never stored.
- **Responsive navigation:** Seven destinations still require deliberate mobile navigation and keyboard behavior.
