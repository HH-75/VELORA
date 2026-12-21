# VELORA
## Project Specification – AI in Programming

- **Project name:** Velora
- **Type:** Personal productivity web application
- **Technology:** HTML, CSS, and vanilla JavaScript
- **Data storage:** Browser `localStorage` only
- **Version:** 2.0

---

## 1. Purpose and scope

Velora is a Dutch-language personal productivity application. The reduced release contains four main sections: Dashboard, Tasks, Notes, and Finances. It must remain small enough for a student to understand, test, and explain during an oral evaluation.

The application has no backend, user accounts, remote database, bank integration, or cloud synchronization. Use no external dependencies unless the project owner explicitly approves them. Existing working code and assets must be preserved while the user-facing scope is reduced.

## 2. Language and visual design

- Interface labels, instructions, validation messages, empty states, and other system-generated user-facing text are Dutch.
- User-entered content may use any language.
- Source code, identifiers, filenames, comments, and technical documentation are English.
- Preserve the existing dark navy, purple, and magenta visual identity, rounded cards, readable typography, sidebar navigation, and mountain background asset.
- Keep the four sections usable at desktop and mobile widths. Do not replace or generate visual assets.
- Display dates as DD/MM/YYYY and times in 24-hour format. There is no Settings section or user-selectable format in this reduced scope.

## 3. Application sections

### 3.1 Dashboard

The Dashboard is an overview, not a second source of records. Derive its content from shared stored data:

- A Dutch welcome message and the current device-local date.
- Today's tasks, overdue incomplete tasks, and task completion controls.
- Today's task timeline and upcoming task activities for today plus the next six local calendar days.
- Current-calendar-month income, expenses, and net change, calculated from stored transactions.
- Goal progress summaries when goal records exist in stored data. Goal creation and management are not part of this reduced release.
- Basic current-week task productivity. The week is Monday through Sunday because Settings is out of scope.
- Useful Dutch empty and unavailable states.

Completing or reopening a task from the Dashboard updates the same stored task occurrence used by the Tasks section. Do not show fabricated totals. Sample records must be clearly identified as sample data.

### 3.2 Tasks

Users can create, view, update, and delete tasks, and complete or reopen a task. A task has a non-empty title and may have a local due date and time. Tasks and completion history persist through localStorage.

Store completion and reopening as separate events. Each event has a unique ID, task occurrence ID, action, timestamp, and local date. The latest event determines the current state. Reopening must not delete earlier completion events.

Recurring tasks, task groups, calendar views, and advanced planning views are not part of the reduced user-facing scope. Existing recurrence-related source code and tests must not be deleted as part of this documentation change.

### 3.3 Notes

Users can create, view, update, and delete plain-text notes. A note requires a non-empty title and body. Notes persist through localStorage. Rich text, checklists, folders, pinning, and search are out of scope for the reduced release.

### 3.4 Finances

Users can create, view, update, and delete income and expense transactions. A transaction has a description, type, strictly positive amount, and valid local date. Store amounts as integer cents. Transaction type determines whether the amount increases or decreases the calculated balance. Monthly summaries use transactions whose dates fall in the current local calendar month.

Budgets, category-budget comparisons, bank connections, and payment execution are out of scope for the reduced release.

## 4. Shared data and business rules

1. **Persistence:** Save successful changes to browser localStorage and retain them after reload, provided browser storage is available.
2. **Sample data:** Load removable sample records on first launch. Users can edit and delete these records normally. Do not reload sample records automatically after the user removes them.
3. **Task history:** Record completion and reopening as separate events. The latest event determines the occurrence's current state. Preserve all prior events.
4. **Productivity:** Current-week productivity is distinct task occurrences with at least one completion event in that Monday–Sunday week and a due date in the same week, divided by all task occurrences due that week, multiplied by 100. Count an occurrence at most once. If no tasks were due, display an unavailable state.
5. **Money:** Amounts are positive integer cents; type determines income or expense. Calculate balances from stored transactions, not entered running totals.
6. **Goal progress:** For a positive target, calculate current value / target value × 100 and cap display at 100%. A zero target displays “Niet ingesteld”; current and target values cannot be negative. This rule supports Dashboard summaries only; goal CRUD is out of scope.
7. **Local dates:** Use the device's local calendar date for task dates, monthly summaries, and the Dashboard. Display dates and times using the fixed formats in Section 2.
8. **Shared records:** Each Dashboard summary must derive from the same stored task, transaction, or goal data as the relevant section. Do not duplicate source records to render a summary.
9. **Empty and zero states:** Do not divide by zero or display misleading values when there is no source data.

## 5. Validation, errors, and safe rendering

- Reject blank task titles and blank note titles or bodies.
- Reject transactions with missing descriptions, invalid dates or types, zero amounts, negative amounts, or amounts that cannot be represented as integer cents.
- Validate before persistence and show a clear Dutch error. Invalid input must not crash the application.
- Handle unavailable localStorage, write failures, malformed JSON, and invalid stored record structures gracefully. Do not overwrite unreadable user data silently.
- Render user-entered content as text using `textContent`. Never use `innerHTML` for user-provided content.
- Preserve the current screen where possible when a storage operation fails.

## 6. Technical architecture

Use semantic HTML, CSS, and vanilla JavaScript. Keep the application understandable and avoid unnecessary dependencies. Separate domain/business rules from UI rendering and storage access. Business rules must be independently testable.

Use the existing hash-based application shell and adapt its user-facing navigation to the four sections. The current source still contains eight routes/placeholders; this specification defines the reduced target, not a claim that the route cleanup has already been implemented. Preserve existing source code while the target is implemented.

## 7. Acceptance criteria and testing

### 7.1 CRUD and persistence

- Users can create, view, update, and delete tasks, notes, and income/expense transactions.
- Task completion and reopening update the same occurrence and append events without erasing history.
- Changes persist after reload. Deleting all sample records does not cause them to be reloaded on the next launch.
- Invalid fields are rejected with Dutch validation messages, and failed saves do not silently discard existing data.

### 7.2 Independently tested business rules

Automated tests must cover at least three separate business rules:

- Task occurrence state is determined by the latest completion/reopening event, while earlier events remain stored.
- Transaction validation rejects non-positive values; integer-cent income and expense calculations produce the correct balance.
- Productivity counts distinct due occurrences with a completion event in the same week and is unavailable when no tasks were due.
- Goal progress caps at 100% and handles a zero target without division by zero.

Tests must include normal cases and relevant edge cases, including repeated completion/reopening events, one-cent transactions, invalid amounts, empty collections, and zero goal targets.

### 7.3 Security, responsiveness, and manual checks

- User text that resembles HTML or JavaScript is displayed literally and does not execute.
- Task, note, and transaction interfaces remain usable at desktop and mobile widths.
- Before course evaluation, manually test essential flows in Chrome and Firefox and on a real phone. Record the results; automated tests do not replace these manual checks.
- The root `README.md` clearly explains the project's standout feature. The documented feature must match implemented behavior. The current standout feature is append-only task completion history, which allows weekly productivity to count each distinct occurrence once.

## 8. Out of scope

The reduced release has no separate Goals, Calendar, Statistics, or Settings section. Also out of scope are goal CRUD, appointments, recurrence and task groups in the user interface, budgets, category-budget reports, note folders/search/checklists/rich text, user accounts, cloud sync, backend services, bank integrations, payments, time tracking, and new external dependencies.

The project may keep existing code for removed or simplified functionality. Do not delete working code merely to make the visible scope smaller. Do not expose out-of-scope features as requirements for the reduced release.

## 9. Course-evaluation readiness

The application must be stable and understandable enough for the student to explain its structure, data flow, validation, persistence, and tested business rules. The project must retain evidence of automated tests and manual Chrome, Firefox, and real-phone checks. Follow any additional course rubric supplied by the instructor; the repository does not replace that rubric.
