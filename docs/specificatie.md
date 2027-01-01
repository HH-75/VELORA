# LIFYTRACK
## Project Specification – AI in Programming

- **Project name:** LifyTrack
- **Tagline:** Take control. Track your life.
- **Type:** Personal productivity web application
- **Technology:** Semantic HTML, CSS, and vanilla JavaScript
- **Data storage:** Browser `localStorage` only
- **Version:** 5.6
- **Status:** Approved target scope; all seven pages are implemented, with release checks remaining

---

## 1. Purpose and scope

LifyTrack is a Dutch-language personal productivity application for organizing tasks, calendar events, notes, personal finances, budgets, and goals. It provides useful summaries without requiring a backend or account. The implementation must remain small and understandable enough for a programming student to test and explain during an oral evaluation.

The approved target has seven destinations: Dashboard, Tasks, Notes, Finances (including budgets), Goals, Mini Games, and Settings. Calendar and Statistics are not standalone pages. Shared calendar activity remains visible in the Dashboard and Tasks planning views; useful calculations and summaries remain with the sections they describe. Mini Games provides Brain Break – Memory Game, Reaction Challenge, and Daily Puzzle without changing productivity records. Existing working functionality and user data must be preserved while the target is implemented. A destination is not considered implemented merely because its data model, calculation, icon, or reference screenshot exists.

There is no backend, user account, remote database, bank connection, payment execution, or cloud synchronization. Use no framework or external runtime dependency. Keep all personal records in browser `localStorage`.

The implementation sequence and phase-specific verification requirements are in [implementation-roadmap.md](implementation-roadmap.md).

## 2. Language, design, and usability

- Interface labels, instructions, validation messages, empty states, and generated user-facing text are Dutch. User-entered content may use any language.
- The owner-provided brand tagline, “Take control. Track your life.”, remains in English.
- Source code, identifiers, filenames, comments, and technical documentation are English.
- Preserve LifyTrack's dark navy and purple visual identity, including its supplied logo and the existing mountain background. Modernize spacing, typography, hierarchy, cards, and navigation without replacing the visual identity or supplied assets.
- Support desktop, tablet, and mobile layouts. Every section and primary action must remain usable by keyboard and touch.
- Provide visible focus, readable contrast, semantic landmarks and headings, accessible names for controls, and clear announcements for validation and save failures.
- Default date display is DD/MM/YYYY and time display is 24-hour. Settings may offer the existing supported alternatives: YYYY-MM-DD and 12-hour time. Stored dates remain ISO local-date keys.
- The default planning week starts Monday. A user preference may change the week start in Tasks & Planning; the Dashboard mini-calendar remains Monday-first, and weekly productivity always uses Monday through Sunday.
- Keep the interface Dutch-only. A language selector is not part of this scope.

## 3. Navigation and shared interactions

The application has seven hash-based destinations, in this order:

1. Dashboard
2. Tasks
3. Notes
4. Finances
5. Goals
6. Mini Games
7. Settings

On desktop, use a persistent sidebar with a clear active route and Settings visually separated as a utility destination. On narrow screens, provide a compact, keyboard-operable navigation disclosure; choosing a route closes it and updates the page title and active state. Direct links, browser back/forward, and unknown-route fallback to Dashboard must work.

Productivity pages use the shared application state and save callback. Mini Games keeps its game records in a separate, validated localStorage key and does not alter productivity data. Dashboard summaries link to the relevant source section where practical. Do not copy records or store derived totals solely to render summaries.

## 4. Application sections

### 4.1 Dashboard

The Dashboard is an overview, not a second source of records. Show:

- A Dutch welcome and the current device-local date.
- Today's tasks, overdue incomplete tasks, and task completion controls.
- Today's scheduled task and appointment activity and the next seven local calendar days.
- Current-calendar-month income, expenses, and net change, with a clear empty-data state.
- Current-month budget use when a matching budget exists.
- Goal progress when goals exist.
- Current-week productivity, using Monday through Sunday regardless of the planning week-start preference.

Provide useful empty/unavailable states and clearly identify sample data while any sample records remain. Summary actions update the underlying record and persist through the shared storage path.

### 4.2 Tasks and planning

Users can create, view, update, complete/reopen, and delete tasks. A task has a non-empty title and optional local due date, time, priority, and recurrence. Supported recurrence choices are none, daily, weekly, and monthly; monthly dates that do not exist in a month use that month's last day. Users can identify completed tasks and organize the list by due date and priority.

Completion and reopening are separate history events. Each event has a unique ID, task occurrence ID, action, timestamp, and local date. The latest event determines the current state; reopening never deletes earlier events. Recurring occurrences have stable occurrence IDs. Day, week, and month planning displays dated task occurrences from the same task data; it does not create duplicate calendar copies. Users can create, edit, and delete appointments from Tasks & Planning; appointment records remain shared with Dashboard and appear alongside tasks where scheduled activity is shown.

### 4.3 Notes

Users can create, view, update, and delete notes with a non-empty title and body. Notes may be assigned to user-created folders, pinned, searched by title and body, and browsed in list or grid layouts. Renaming a folder keeps its notes; deleting a folder preserves its notes as unfiled.

The editor supports safe inline formatting, headings, lists, links, and checklists. Store note content as text/Markdown and render formatting through safe DOM methods; never interpret user content as HTML. Existing notes without folder or pin metadata remain valid and unchanged until the user edits them. Folder and note updates use the existing validated localStorage save path.

Attachments, collaborative editing, and synchronization are out of scope.

### 4.4 Finances and budgets

Users can create, view, update, and delete income and expense transactions. A transaction has a non-empty description, type, positive amount, category, and valid local date. Store amounts as positive safe integer cents; type determines whether the amount increases or decreases the balance. Validate before saving.

Provide transaction filtering by period, type, and category, plus monthly and all-time totals with their period clearly labelled. Derive totals and useful expense/income breakdowns from transaction records. Dashboard financial charts and summaries remain in their relevant context; there is no standalone Statistics destination. Use EUR as the default display currency; do not connect to banks or execute payments.

Users can also create, view, update, and delete monthly budgets in this same destination. A budget has a month and a positive safe integer-cent limit. It may apply to all spending or to one transaction category. Allow at most one overall budget and one budget per category for each month. For category budgets, compare only expense transactions in that category and month. Show spent, remaining, or exceeded amounts without changing the source transactions. The existing monthly budget record without a category remains an overall budget. There is no rollover, bank connection, or automated transaction import.

### 4.5 Goals

Users can create, view, update, and delete goals. A goal has a non-empty title, non-negative current and target values, and an optional unit and target date. A zero target displays “Niet ingesteld”; for a positive target, progress is current value divided by target value, capped at 100%.

Progress is updated explicitly by the user. Goal values are not automatically inferred from task completion or finance records. This keeps goal semantics understandable and prevents misleading totals.

Useful calculations remain with the workflows they describe: weekly productivity and scheduled activity in Dashboard and Tasks & Planning; transaction and budget summaries in Finances; and current progress in Goals. These values derive from shared source records and are not stored separately. Do not add a standalone Statistics page.

### 4.6 Mini Games

The Mini Games overview provides a separate card and play action for Brain Break – Memory Game, Reaction Challenge, and Daily Puzzle. Show only statistics derived from saved records; do not seed or display invented scores. Each game has its own responsive, keyboard-accessible play view and independently testable domain rules.

#### Brain Break – Memory Game

The memory game uses twelve shuffled cards representing six matching pairs. Players reveal no more than two unmatched cards at a time. A matching pair remains visible; a mismatch is hidden again after a short delay. Matched cards and the completed round cannot be changed by further flips. A new round reshuffles the deck and resets its timer, attempts, and progress.

Start the timer on the first card flip. Count one attempt for each two-card comparison and show elapsed time, attempts, found pairs, and progress. Clearly announce when all pairs have been found. Provide an accessible New Game control, keyboard-operable card buttons, visible focus, responsive layouts, and reduced-motion behavior.

#### Reaction Challenge

Each session consists of five attempts. Starting an attempt shows a waiting state followed by a randomly selected delay between 1,500 and 5,000 milliseconds, then a clear signal. Clicking during the waiting state is a false start and consumes that attempt. Accept no more than one result for an attempt. Show each successful reaction in milliseconds and, at session end, show the best and average successful reaction times; a session containing only false starts has no reaction-time result.

Persist completed-session counts, attempts, false starts, successful reactions, total reaction time, personal-best reaction, and best session average in the dedicated `lifytrack.reactionChallenge.v1` localStorage key. An incomplete session is not counted as a completed session.

#### Daily Puzzle

Select one puzzle deterministically from the bundled, tested collection of 27 puzzles using the user's local `YYYY-MM-DD` calendar date. The finite collection cycles after 27 days; do not imply unlimited unique puzzles. A refresh on the same local date must retain the same puzzle and the player's progress. The collection includes getallenreeksen, patronen, and reasoning puzzles, each with explicit accepted answers, a solution, and at most two progressive hints. Existing progress and completion history created with the earlier nine-puzzle rotation remains valid and keeps its original puzzle.

Accept an answer through a labelled form and clearly report whether it is correct. A correct solve or an explicit give-up with the solution shown completes that day's challenge once. Record whether it was solved correctly separately, so completed days and correct answers are not conflated. The current streak counts consecutive completed local dates ending today, or yesterday when today's puzzle is not yet complete; longest streak is derived from the full completion history.

Persist daily progress and completed-date history in the dedicated `lifytrack.dailyPuzzle.v1` key. Store the local date, deterministic puzzle ID, attempts, hints used, completion status, and whether each completed day was solved. Do not mark a failed write as saved: retain the last successfully saved records, report the failure, and offer a retry for pending progress. If the page is refreshed before a successful retry, restore only the last saved progress. A duplicate completion for a date must not increment statistics. Show completed puzzles, correct solves, current streak, and longest streak from saved records.

All three game keys remain separate from the existing productivity keys and from one another. Validate stored records before use; if JSON, structure, storage reads, or writes fail, report the error and preserve existing records. The explicit Settings clear-data action removes all three game keys. New Settings exports use a versioned LifyTrack backup containing validated productivity state and all three game records. Imports of older productivity-only backups remain supported and leave the current game records untouched.

### 4.7 Settings

Settings persist locally and provide only application preferences and data controls:

- Date display: DD/MM/YYYY or YYYY-MM-DD.
- Time display: 24-hour or 12-hour.
- Planning week start: Monday or Sunday. This preference affects Tasks & Planning views, not the Dashboard mini-calendar or the Monday–Sunday productivity calculation.
- Comfortable or compact content density while preserving the dark navy and purple visual identity.
- Export and validated import of a versioned complete LifyTrack JSON backup, including all three Mini Games records; continue accepting older productivity-only backups without changing existing game records.
- Clear local LifyTrack data, including Mini Games records, after explicit confirmation.

Settings remain Dutch-only. There are no accounts, sync controls, remote services, or language selector.

## 5. Data and compatibility

### 5.1 Existing storage

The current application stores schema version 2 under `velora.applicationData.v2`. It can migrate a legacy record from `velora.applicationData.v1`, which uses `schemaVersion: 1`. The current state contains `tasks`, `taskEvents`, `appointments`, `transactions`, `budgets`, `goals`, `notes`, optional `noteFolders`, settings, and a `sampleDataLoaded` flag.

The expanded implementation must introduce an explicit, tested schema migration before changing the stored shape. When no expanded-format record exists, migrate the current v1 record without losing user data. Keep the original v1 value intact until the migrated value has passed validation and has been written successfully. If parsing, validation, or writing fails, report the error and do not replace the only readable copy. Never reload sample records merely because a user deleted them.

### 5.2 Migration mapping

- Preserve task IDs, titles, due dates, times, recurrence values, priorities, and occurrence IDs. Preserve every completion/reopening event and its timestamp, action, and occurrence ID.
- Preserve appointment IDs, titles, local dates, and times.
- Preserve transaction IDs, descriptions, types, positive integer cents, dates, and categories. During v1 migration, if a transaction description is missing or unusable, use a non-empty legacy text field when available; otherwise use `Onbekende transactie` while preserving the record and its other fields.
- Preserve note IDs, titles, bodies, sample flags, and any existing optional folder/pin metadata. New folder records and note references are validated before persistence.
- Preserve goal IDs, titles, current values, target values, and sample flags. New optional unit and target-date fields must not be guessed for old records.
- Preserve each existing budget ID, month, amount, and sample flag. A missing category scope means an overall budget.
- Preserve supported date/time settings and the sample-data-loaded flag. Default new preferences without overwriting existing valid preferences.

Migration and import must validate record shapes, dates, amounts, supported enum values, IDs, and cross-record references where applicable. Invalid or unknown data must not be silently discarded or treated as a successful migration.

### 5.3 Persistence and derived data

Use localStorage only and retain the current centralized persistence boundary for application data. Mini Games uses its separate validated record key described above. Save a successfully validated complete application state; report unavailable storage and quota/write errors in Dutch. Do not persist dashboard totals, productivity percentages, budget remaining amounts, or other values that can be derived from source records.

New export files use a versioned envelope with the shared productivity application state and validated records from all three separate Mini Games keys. Import validates the entire file, including every game record, before offering a confirmed replacement; invalid files must not write any current key. Older productivity-only state files remain importable and replace only productivity state, leaving current Mini Games records unchanged. Clearing data requires confirmation, removes both productivity data and Mini Games records, and leaves the application in a valid empty state without re-seeding samples on the next launch.

## 6. Validation, errors, and safe rendering

- Validate task, appointment, note, transaction, budget, goal, setting, Mini Games record, import, and migrated data before persistence.
- Reject blank required text, invalid dates/times, unsupported types, negative or non-integer monetary amounts, and invalid goal/budget values with clear Dutch errors.
- Preserve the current screen and stored data when a save, import, or migration fails.
- Render user-entered content using `textContent` and safe DOM methods. Never insert user-controlled content as HTML, attributes, or executable code.
- Use confirmation for destructive actions that remove records or replace/clear all data.

## 7. Technical architecture

Continue using semantic HTML, CSS, and vanilla JavaScript ES modules. Do not introduce a framework or external runtime dependency. Preserve the existing separation:

- `js/router.js` resolves routes and shared navigation.
- `js/pages/` owns DOM rendering and page interactions.
- `js/domain/` owns validation and independently testable business rules.
- `js/storage.js` owns local persistence, state validation, and migration.
- `js/memoryGameStorage.js` owns the isolated Mini Games record key and validation.
- `js/domain/memoryGame.js` owns the independently testable memory-game rules.
- `js/reactionChallengeStorage.js` and `js/dailyPuzzleStorage.js` own their separate validated game records.
- `js/domain/reactionChallenge.js` and `js/domain/dailyPuzzle.js` own independently testable rules and statistics.
- `js/backup.js` owns the versioned complete backup envelope, legacy productivity-only import compatibility, and validated game-record replacement.
- `js/data/` owns first-launch sample data.

Productivity pages use the shared application state and save callback; Mini Games receives its dedicated storage adapter. Page renderers do not otherwise own persistence. Keep modules small enough for a student to explain. Extract shared rendering or state helpers only when needed by multiple sections.

## 8. Acceptance and testing requirements

### 8.1 Functional coverage

Automated tests must cover CRUD and validation for each editable record type; route behavior; persistence and migration; storage failures; and safe handling of user text. All seven destinations must be reachable and usable at supported viewport sizes.

### 8.2 Business rules and edge cases

Maintain automated coverage for at least these independent rules:

- Task occurrence state follows the latest completion/reopening event while preserving history; repeated actions and recurrence boundaries are handled correctly.
- Productivity counts distinct due occurrences with a completion event in the same Monday–Sunday week, and is unavailable when no tasks are due.
- Transaction validation rejects non-positive/non-integer-cent values; income, expenses, and balances derive correctly, including one-cent and empty cases.
- Monthly and category budgets include only matching expense transactions and handle empty, exact-limit, and exceeded cases.
- Goal progress rejects negative values, handles zero targets, and caps at 100%.
- Memory Game creates six shuffled pairs, blocks invalid flips, resolves matches/mismatches, and validates/persists personal-best records separately from application data.
- Reaction Challenge uses a random signal delay, counts false starts as attempts, accepts one result per attempt, calculates session statistics, and persists only completed sessions.
- Daily Puzzle selection is stable for a user's local date, accepted answers/hints/solutions are validated, completions are unique by date, and consecutive/longest streaks derive from saved history.
- Daily Puzzle exercises every puzzle in the finite 27-day rotation; failed writes keep the last saved state and a retry can persist pending progress.
- Local date/time conversion, planning week preference, and date boundaries remain correct around month/year transitions and daylight-saving changes.

### 8.3 Compatibility, accessibility, and release checks

- Migration tests preserve every existing v1 record and event, preserve sample deletion state, and leave the old value intact on migration failure.
- Import/export tests cover complete versioned backups, validation of each game record, older productivity-only backup compatibility, unsupported versions, and non-destructive failure.
- Test keyboard-only navigation, focus visibility, form labels/errors, announcements, and confirmation flows.
- Test safe rendering with text resembling HTML or JavaScript; it must display literally and never execute.
- Run `node --test tests/*.test.js`, JavaScript syntax checks, and `git diff --check`.
- Manually test essential flows in current Chrome and Firefox and on a real phone; record results. Automated tests do not replace manual verification.

## 9. Out of scope

Accounts, authentication, backend services, cloud sync, remote databases, bank integrations, payment execution, collaborative notes, external runtime dependencies, additional Mini Games beyond the three approved games, and automatic inference of goal progress are out of scope. Do not add these capabilities without a later approved specification change.

## 10. Student and project readiness

The project must remain understandable enough for the student to explain its architecture, data flow, validation, migration, persistence, and business rules. Keep the README implementation status accurate; distinguish the approved target from functionality that is actually complete. Follow any additional instructor rubric supplied for evaluation.
