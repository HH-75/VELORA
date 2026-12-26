# VELORA
## Project Specification – AI in Programming

- **Project name:** Velora
- **Type:** Personal productivity web application
- **Technology:** Semantic HTML, CSS, and vanilla JavaScript
- **Data storage:** Browser `localStorage` only
- **Version:** 3.0
- **Status:** Approved target scope; implementation is incremental

---

## 1. Purpose and scope

Velora is a Dutch-language personal productivity application for organizing tasks, calendar events, notes, personal finances, budgets, and goals. It provides useful summaries without requiring a backend or account. The implementation must remain small and understandable enough for a programming student to test and explain during an oral evaluation.

The approved target has nine sections: Dashboard, Tasks, Calendar, Notes, Finances, Budgets, Goals, Statistics, and Settings. Existing working functionality and user data must be preserved while the target is implemented. A section is not considered implemented merely because its data model, calculation, icon, or reference screenshot exists.

There is no backend, user account, remote database, bank connection, payment execution, or cloud synchronization. Use no framework or external runtime dependency. Keep all personal records in browser `localStorage`.

The implementation sequence and phase-specific verification requirements are in [implementation-roadmap.md](implementation-roadmap.md).

## 2. Language, design, and usability

- Interface labels, instructions, validation messages, empty states, and generated user-facing text are Dutch. User-entered content may use any language.
- Source code, identifiers, filenames, comments, and technical documentation are English.
- Preserve Velora's dark navy and purple visual identity, including its supplied logo and mountain background. Modernize spacing, typography, hierarchy, cards, and navigation without replacing the visual identity or supplied assets.
- Support desktop, tablet, and mobile layouts. Every section and primary action must remain usable by keyboard and touch.
- Provide visible focus, readable contrast, semantic landmarks and headings, accessible names for controls, and clear announcements for validation and save failures.
- Default date display is DD/MM/YYYY and time display is 24-hour. Settings may offer the existing supported alternatives: YYYY-MM-DD and 12-hour time. Stored dates remain ISO local-date keys.
- The default calendar week starts Monday. A user preference may change the Calendar's displayed week start; weekly productivity statistics always use Monday through Sunday.
- Keep the interface Dutch-only. A language selector is not part of this scope.

## 3. Navigation and shared interactions

The application has nine hash-based destinations, in this order:

1. Dashboard
2. Tasks
3. Calendar
4. Notes
5. Finances
6. Budgets
7. Goals
8. Statistics
9. Settings

On desktop, use a persistent sidebar with a clear active route and Settings visually separated as a utility destination. On narrow screens, provide a compact, keyboard-operable navigation disclosure; choosing a route closes it and updates the page title and active state. Direct links, browser back/forward, and unknown-route fallback to Dashboard must work.

All pages use the shared application state and save callback. A successful edit on one page is reflected on every other page that summarizes or displays the same record. Dashboard cards and statistics link to the relevant source section where practical. Do not copy records or store derived totals solely to render summaries.

## 4. Application sections

### 4.1 Dashboard

The Dashboard is an overview, not a second source of records. Show:

- A Dutch welcome and the current device-local date.
- Today's tasks, overdue incomplete tasks, and task completion controls.
- Today's scheduled task and appointment activity and the next seven local calendar days.
- Current-calendar-month income, expenses, and net change, with a clear empty-data state.
- Current-month budget use when a matching budget exists.
- Goal progress when goals exist.
- Current-week productivity, using Monday through Sunday regardless of the Calendar week-start preference.

Provide useful empty/unavailable states and clearly identify sample data while any sample records remain. Summary actions update the underlying record and persist through the shared storage path.

### 4.2 Tasks

Users can create, view, update, complete/reopen, and delete tasks. A task has a non-empty title and optional local due date, time, priority, and recurrence. Supported recurrence choices are none, daily, weekly, and monthly; monthly dates that do not exist in a month use that month's last day. Users can identify completed tasks and organize the list by due date and priority.

Completion and reopening are separate history events. Each event has a unique ID, task occurrence ID, action, timestamp, and local date. The latest event determines the current state; reopening never deletes earlier events. Recurring occurrences have stable occurrence IDs. Calendar displays dated task occurrences from this same task data; it does not create duplicate calendar copies.

### 4.3 Calendar

Calendar displays dated tasks and appointments from their shared source records. Provide month, week, and agenda views, navigation between periods, and a clear current-date action. Users can create, view, update, and delete appointments with a non-empty title and valid local date and time. Selecting a task opens or links to its task editing flow; changing a task in Calendar updates the same task record.

The Calendar week start follows Settings. Calendar view state is navigational UI state, not a duplicated record store. Recurring tasks are expanded from task recurrence rules; appointments do not recur in this release.

### 4.4 Notes

Users can create, view, update, and delete plain-text notes. A note requires a non-empty title and body. Provide a simple text search across titles and bodies so users can find an existing note. Search does not modify or duplicate stored note content.

Rich text, attachments, collaborative editing, and synchronization are out of scope.

### 4.5 Finances

Users can create, view, update, and delete income and expense transactions. A transaction has a non-empty description, type, positive amount, category, and valid local date. Store amounts as positive safe integer cents; type determines whether the amount increases or decreases the balance. Validate before saving.

Provide transaction filtering by period, type, and category, plus monthly and all-time totals with their period clearly labelled. Derive totals from transaction records. Use EUR as the default display currency; do not connect to banks or execute payments.

### 4.6 Budgets

Users can create, view, update, and delete monthly budgets. A budget has a month and a positive safe integer-cent limit. It may apply to all spending or to one transaction category. For category budgets, compare only expense transactions in that category and month. Show spent, remaining, or exceeded amounts without changing the source transactions.

The existing monthly budget record without a category remains an overall budget. There is no rollover, bank connection, or automated transaction import.

### 4.7 Goals

Users can create, view, update, and delete goals. A goal has a non-empty title, non-negative current and target values, and an optional unit and target date. A zero target displays “Niet ingesteld”; for a positive target, progress is current value divided by target value, capped at 100%.

Progress is updated explicitly by the user. Goal values are not automatically inferred from task completion or finance records. This keeps goal semantics understandable and prevents misleading totals.

### 4.8 Statistics

Statistics derive from the same task, transaction, budget, and goal records as the other sections:

- Task productivity by week, with distinct due occurrences counted once. A task occurrence is productive for a week if it has at least one completion event in that Monday–Sunday week and was due in that same week.
- Finance totals and income/expense trends grouped by calendar month.
- Budget use compared with actual expense transactions for the matching month and scope.
- Current goal progress where goal data exists.

Show the selected period, explain unavailable states, and do not fabricate historical goal progress. Historical goal trends require a separately approved history model and are not part of this specification.

### 4.9 Settings

Settings persist locally and provide only application preferences and data controls:

- Date display: DD/MM/YYYY or YYYY-MM-DD.
- Time display: 24-hour or 12-hour.
- Calendar week start: Monday or Sunday. This preference does not change the Monday–Sunday productivity calculation.
- Comfortable or compact content density while preserving the dark navy and purple visual identity.
- Export and validated import of a Velora JSON data file.
- Clear all local Velora data after explicit confirmation.

Settings remain Dutch-only. There are no accounts, sync controls, remote services, or language selector.

## 5. Data and compatibility

### 5.1 Existing storage

The current application uses the `velora.applicationData.v1` localStorage key with `schemaVersion: 1`. The current state contains `tasks`, `taskEvents`, `appointments`, `transactions`, `budgets`, `goals`, `notes`, settings, and a `sampleDataLoaded` flag.

The expanded implementation must introduce an explicit, tested schema migration before changing the stored shape. When no expanded-format record exists, migrate the current v1 record without losing user data. Keep the original v1 value intact until the migrated value has passed validation and has been written successfully. If parsing, validation, or writing fails, report the error and do not replace the only readable copy. Never reload sample records merely because a user deleted them.

### 5.2 Migration mapping

- Preserve task IDs, titles, due dates, times, recurrence values, priorities, and occurrence IDs. Preserve every completion/reopening event and its timestamp, action, and occurrence ID.
- Preserve appointment IDs, titles, local dates, and times.
- Preserve transaction IDs, descriptions, types, positive integer cents, dates, and categories.
- Preserve note IDs, titles, bodies, and sample flags.
- Preserve goal IDs, titles, current values, target values, and sample flags. New optional unit and target-date fields must not be guessed for old records.
- Preserve each existing budget ID, month, amount, and sample flag. A missing category scope means an overall budget.
- Preserve supported date/time settings and the sample-data-loaded flag. Default new preferences without overwriting existing valid preferences.

Migration and import must validate record shapes, dates, amounts, supported enum values, IDs, and cross-record references where applicable. Invalid or unknown data must not be silently discarded or treated as a successful migration.

### 5.3 Persistence and derived data

Use localStorage only and retain the current centralized persistence boundary. Save a successfully validated complete state; report unavailable storage and quota/write errors in Dutch. Do not persist dashboard totals, productivity percentages, budget remaining amounts, or other values that can be derived from source records.

Export contains only Velora application data. Import validates the complete file before offering a confirmed replacement; it must never merge or overwrite current data silently. Clearing data requires confirmation and leaves the application in a valid empty state without re-seeding samples on the next launch.

## 6. Validation, errors, and safe rendering

- Validate task, appointment, note, transaction, budget, goal, setting, import, and migrated data before persistence.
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
- `js/data/` owns first-launch sample data.

Pages use the shared application state and save callback; they do not own persistence. Keep modules small enough for a student to explain. Extract shared rendering or state helpers only when needed by multiple sections.

## 8. Acceptance and testing requirements

### 8.1 Functional coverage

Automated tests must cover CRUD and validation for each editable record type; route behavior; persistence and migration; storage failures; and safe handling of user text. All eight content sections plus Settings must be reachable and usable at supported viewport sizes.

### 8.2 Business rules and edge cases

Maintain automated coverage for at least these independent rules:

- Task occurrence state follows the latest completion/reopening event while preserving history; repeated actions and recurrence boundaries are handled correctly.
- Productivity counts distinct due occurrences with a completion event in the same Monday–Sunday week, and is unavailable when no tasks are due.
- Transaction validation rejects non-positive/non-integer-cent values; income, expenses, and balances derive correctly, including one-cent and empty cases.
- Monthly and category budgets include only matching expense transactions and handle empty, exact-limit, and exceeded cases.
- Goal progress rejects negative values, handles zero targets, and caps at 100%.
- Local date/time conversion, Calendar week preference, and date boundaries remain correct around month/year transitions and daylight-saving changes.

### 8.3 Compatibility, accessibility, and release checks

- Migration tests preserve every existing v1 record and event, preserve sample deletion state, and leave the old value intact on migration failure.
- Import/export tests cover valid data, malformed data, unsupported schema versions, and non-destructive failure.
- Test keyboard-only navigation, focus visibility, form labels/errors, announcements, and confirmation flows.
- Test safe rendering with text resembling HTML or JavaScript; it must display literally and never execute.
- Run `node --test tests/*.test.js`, JavaScript syntax checks, and `git diff --check`.
- Manually test essential flows in current Chrome and Firefox and on a real phone; record results. Automated tests do not replace manual verification.

## 9. Out of scope

Accounts, authentication, backend services, cloud sync, remote databases, bank integrations, payment execution, collaborative notes, external runtime dependencies, and automatic inference of goal progress are out of scope. Do not add these capabilities without a later approved specification change.

## 10. Student and project readiness

The project must remain understandable enough for the student to explain its architecture, data flow, validation, migration, persistence, and business rules. Keep the README implementation status accurate; distinguish the approved target from functionality that is actually complete. Follow any additional instructor rubric supplied for evaluation.
