# VELORA
## Project Specification – AI in Programming

**Project name:** Velora\
**Type:** Personal planning and productivity web application\
**Technology:** HTML, CSS, and vanilla JavaScript\
**Data storage:** Browser `localStorage` only\
**Version:** 1.4

---

## 1. Project overview

Velora is a personal web application for organizing tasks, planning, notes, finances, goals, appointments, and statistics in one place. Users can create, view, update, and delete their own tasks, notes, financial transactions, and goals. The application runs in the browser and stores data locally using `localStorage`.

The application has eight pages: Dashboard, Tasks & Planning, Notes, Finances, Goals & Progress, Calendar, Statistics, and Settings. Its user interface is in Dutch to match the supplied reference screenshots. Technical documentation, source code, identifiers, filenames, and comments use English.

Velora has no backend, online account system, bank integration, or cloud synchronization. Avoid external dependencies. Keep the implementation and feature scope manageable for a student portfolio project.

## 2. Audience

Velora is intended for people who want to manage personal planning and productivity in one place. The interface should be clear and usable by people without technical knowledge.

## 3. Design and responsive behavior

The eight supplied screenshots are the visual reference. Preserve their shared design characteristics:

- Dark navy and purple backgrounds, with purple and pink gradients for primary actions and selected navigation.
- Rounded cards, clear typography, and readable contrast.
- A persistent left navigation sidebar on desktop and a consistent page header.
- Reusable buttons, cards, forms, and status indicators.
- The existing mountain landscape image in `background pic/`; do not source or generate another image.
- Responsive layouts that keep navigation and page content usable on desktop and mobile screens.

The screenshots show dense desktop dashboards. At smaller widths, content must adapt without making essential controls inaccessible. The exact responsive breakpoints are an implementation detail.

## 4. Pages and functional requirements

### 4.1 Dashboard

The Dashboard is the start page and summarizes information from the other pages:

- Welcome message and current date.
- Completed task count and today's tasks.
- Daily planning and upcoming tasks.
- Monthly budget and financial summary.
- Savings-goal progress and goal summary.
- Productivity summary.

Displayed values must be derived from the same stored records used by the relevant pages. Dashboard task completion must update the shared task data.

### 4.2 Tasks & Planning

Users can:

- Create, view, update, and delete tasks.
- Complete and reopen task occurrences.
- Create, update, and delete task groups.
- Assign a group, date, optional time, and priority to a task.
- Set daily, weekly, or monthly recurrence.
- View tasks and planning by day, week, or month.
- View task completion progress.

Example groups may include Study, Work, Gym, Private, and Finances. Tasks may be ungrouped, including after their group is deleted.

Deleting a task group does not delete its tasks. Tasks in the deleted group become ungrouped.

A recurring task has occurrences. Completing one occurrence changes only that occurrence; future occurrences remain incomplete. Editing a recurring task changes future occurrences only; completed and historical occurrences remain unchanged. Deleting a recurring task removes its future incomplete occurrences but preserves historical occurrences. For monthly recurrence, if the selected day does not exist in a month, use that month's last valid day (for example, day 31 becomes day 28 or 29 in February). Overdue tasks remain visible until completed or deleted. The calendar and dashboard use the same task and occurrence data; they must not create duplicate task records.

### 4.3 Notes

Users can:

- Create, view, update, and delete notes.
- Organize notes in folders.
- Pin and unpin notes.
- Search notes.
- Use plain text and checklists.
- See the last-modified date.

Example folders may include Study, Projects, and Personal. Notes use plain text and checklists only; a complex rich-text editor is out of scope.

Deleting a note folder does not delete its notes. Move notes in the deleted folder to the default folder named “Overige”.

### 4.4 Finances

Users can:

- Create, view, update, and delete income and expense transactions.
- Categorize transactions.
- Set and view one overall monthly budget and optional monthly category budgets.
- View spending by category and compare income with expenses.
- View savings goals and their progress.
- View a balance calculated from stored transactions.

Example categories may include Food, Transport, Housing, Entertainment, and Education. Transaction amounts must be strictly positive; the transaction type determines whether an amount is income or expense. Store monetary values as integer cents to avoid floating-point currency calculation errors. Display amounts as euros in the Dutch UI. Calculate budget usage from actual expense transactions in the corresponding calendar month. Category spending counts toward both its category budget and the overall budget. Velora does not execute payments or connect to bank accounts.

### 4.5 Goals & Progress

Users can:

- Create, view, update, and delete goals.
- Categorize goals.
- Set a current value, target value, and deadline.
- Update progress and view a calculated progress percentage.
- Pause and complete goals.

Current and target values cannot be negative. For a positive target, calculate progress as current value / target value × 100 and cap displayed progress at 100%. A zero target displays “Niet ingesteld”; do not divide by zero.

### 4.6 Calendar

The Calendar displays shared tasks and appointments. Use the device's local time zone. Store and display appointments using their local date and time, and preserve the intended local appointment time. If a selected local appointment time does not exist because of the transition to summer time, reject it and ask the user to select a valid time. If a local appointment time occurs twice because of the transition to winter time, require the user to explicitly choose the first or second occurrence. Users can:

- View day, week, month, and agenda layouts.
- Navigate to the previous or next period.
- Select a date.
- Create, view, update, and delete appointments.
- View tasks and appointments for a selected day.

Tasks shown here must be the same tasks stored in Tasks & Planning. Appointments are stored once and are shared with relevant views. Completing a task from a calendar view updates its shared occurrence.

### 4.7 Statistics

Statistics must be calculated from actual application data, not fabricated sample metrics. Users can inspect statistics by week, month, quarter, and year. The page may show:

- Completed tasks and productivity by day.
- Goal progress.
- Income and expenses.
- Spending compared with budget.
- Active-day streak.

Productivity is the number of tasks completed within the selected period that were due within that same period / the number of all tasks due within the selected period × 100. If no tasks were due in the period, show productivity as unavailable instead of a percentage. An active-day streak is the number of consecutive local calendar days with at least one completed task. Use the device's local calendar and time for all statistics. A week follows the user's configured first day of the week. A quarter is a calendar quarter (January–March, April–June, July–September, or October–December). A year runs from January 1 through December 31. Each statistic must use its defined source data and reporting period consistently with the relevant page. A metric without enough data should show an empty or unavailable state, not an invented value. Time distribution and time tracking are out of scope.

### 4.8 Settings

Users can configure:

- Date format: DD/MM/YYYY (default, Belgian format) or YYYY-MM-DD.
- Time format: 24-hour (default, for example 14:30) or 12-hour (for example 2:30 PM).
- Start page.
- First day of the week.
- Dark, light, or system theme.
- Accent color.
- Automatic dark mode.

Users can change date and time format preferences in Settings. Save these preferences in `localStorage` and apply the selected formats consistently throughout the application. Formatting must not change the actual stored dates or times. The application has a Dutch-only interface and no language preference. Account, synchronization, privacy/security account services, and Help pages are not implemented. Do not add a Help page.

## 5. General business rules

1. **Persistence:** Successful user changes are saved locally and remain available after reloading the application, subject to browser storage availability.
2. **Shared data:** A record displayed in multiple views uses the same stored record. In particular, tasks and task occurrences are shared between Dashboard, Tasks & Planning, Calendar, and statistics as relevant; appointments are shared between Calendar and relevant summaries.
3. **Money:** Transaction amounts must be strictly positive. Transaction type determines whether the amount is income or expense. Store all amounts as integer cents. Calculate balances from stored transactions. Do not calculate currency totals using floating-point euro values.
4. **Budgets:** Support one overall monthly budget and optional monthly category budgets. Calculate usage from actual expense transactions in the corresponding calendar month. Category spending counts toward both its category budget and the overall budget.
5. **Goal progress:** Current and target values cannot be negative. For a positive target, calculate current value / target value × 100 and cap displayed progress at 100%. Display “Niet ingesteld” for a zero target and do not divide by zero.
6. **Recurring tasks:** Support daily, weekly, and monthly recurrence. Completing one occurrence does not complete future occurrences. Monthly occurrences use the last valid day when the selected day does not exist. Editing changes future occurrences only; deleting removes future incomplete occurrences. Completed and historical occurrences remain unchanged.
7. **Local date and time:** Use the device's local time zone. Store and display appointments using local date and time. If a selected local appointment time does not exist because of the transition to summer time, reject it and ask the user to select a valid time. If a local appointment time occurs twice because of the transition to winter time, require the user to explicitly choose the first or second occurrence. Preserve the intended local appointment time.
8. **Date and time formatting:** Default to DD/MM/YYYY (Belgian format) and 24-hour time. Users can choose YYYY-MM-DD and 12-hour time in Settings. Save preferences in `localStorage` and apply them consistently throughout the application. Formatting does not change stored dates or times.
9. **Statistics:** Productivity is the number of tasks completed within the selected period that were due within that same period / the number of all tasks due within the selected period × 100. If no tasks were due, display productivity as unavailable. An active-day streak counts consecutive local calendar days with at least one completed task. Use the device's local calendar and time. Weeks follow the configured first day of the week; quarters are Jan–Mar, Apr–Jun, Jul–Sep, and Oct–Dec; years run Jan 1–Dec 31. Time distribution and time tracking are out of scope.
10. **Sample data:** Load removable sample data on first launch. Users can edit and delete sample records normally. Do not automatically reload sample data after the user deletes it.
11. **Validation:** Validate user input before saving. Required values must be present and values must be valid for their field. Show a clear Dutch error message and do not crash on invalid input.
12. **Safe rendering:** Render user-provided content as text using `textContent`. Do not interpret user input as executable HTML or JavaScript.
13. **Storage errors:** Handle invalid or unavailable `localStorage` gracefully. The application must not crash if stored data cannot be read or written; communicate the issue clearly and preserve the current screen where possible.
14. **Empty and zero states:** Do not display misleading derived values when there is no source data. Avoid division by zero in all calculated percentages and ratios.

## 6. Data storage

Use browser `localStorage` only. No backend, remote database, user accounts, or cloud synchronization is part of the project.

Persist at least:

- Tasks, task groups, and recurring-task occurrence state.
- Notes, checklists, and note folders.
- Income and expense transactions.
- Budgets.
- Goals.
- Appointments.
- User settings.

On first launch, Velora loads removable sample data so that the interface is understandable immediately. Users can edit or delete sample records as normal records. Do not automatically reload sample data after the user deletes it. Sample data must not be presented as real user history or used to fabricate statistics.

## 7. Validation and error handling

At minimum:

- A task must have a non-empty title.
- A transaction must have a strictly positive amount and a valid transaction type. Its amount is stored as integer cents.
- A goal must have valid, non-negative current and target values. A zero target displays “Niet ingesteld”.
- A deadline or appointment date must be a valid date.
- Required fields must be checked before saving.
- Invalid input produces a clear Dutch message and does not crash the application.
- An unsaved note edit must not be silently lost when a save action is available.
- Invalid or unavailable local storage must be handled gracefully.

Deleting a task group moves its tasks to an ungrouped state without deleting them. Deleting a note folder moves its notes to the default “Overige” folder without deleting them. Apply these behaviors consistently and do not silently leave records inconsistent. Define field-specific validation for groups, folders, and other records before implementing those interactions.

## 8. Technical architecture

Build with:

- HTML for semantic structure.
- CSS for layout, design tokens, components, and responsive behavior.
- Vanilla JavaScript for page interactions, data operations, calculations, validation, and rendering.

Use separate files and keep business logic separate from UI code. Keep the architecture small and understandable. At least three business rules must be implemented as independently testable logic and tested. Suitable candidates are money calculations, goal progress, and recurring-task occurrence completion. No external dependency is required by this specification.

User-provided content must be rendered safely using `textContent`. Do not add a backend, account system, cloud sync, bank connection, or other unapproved feature.

## 9. Acceptance criteria and testing

Test the rules and interactions below. Tests must cover normal cases and the listed edge cases. The exact test runner or manual test setup may be selected during implementation, provided the business logic can be tested independently from the UI.

### 9.1 Tasks and recurrence

- Creating a valid task makes it appear in the task list and relevant calendar/dashboard views.
- Completing or reopening a task from one view updates that same task occurrence in other relevant views.
- Completing one occurrence of a recurring task leaves future occurrences incomplete.
- Daily, weekly, and monthly recurrence produce occurrences according to their configured interval.
- For monthly recurrence on the 29th, 30th, or 31st, use the last valid day in a shorter month; for example, the 31st becomes February 28 or 29.
- Editing a recurring task changes future occurrences only; completed and historical occurrences remain unchanged.
- Deleting a recurring task removes future incomplete occurrences but preserves completed and historical occurrences.
- An overdue, incomplete task remains visible.
- A task with a blank title cannot be saved.
- Deleting a task group leaves its tasks intact and makes them ungrouped.
- Edge cases to test: completing an already completed occurrence; editing after some occurrences are completed; deleting after some occurrences are completed; and monthly recurrence in February, including leap years.

### 9.2 Money and budgets

- Adding income increases the calculated balance by the stored integer-cent amount.
- Adding an expense decreases the calculated balance by its stored integer-cent amount.
- Updating or deleting a transaction updates all relevant summaries.
- Overall and optional category budget usage is derived from actual expense transactions in the corresponding calendar month. Category spending counts toward both its category budget and the overall budget.
- Edge cases to test: zero budget, zero expenses, a one-cent transaction, rejection of zero and negative transaction amounts, and an expense assigned to a category with both category and overall budgets.

### 9.3 Goal progress

- For a positive target, progress is current value / target value × 100, capped at 100% for display.
- Updating a goal value updates its progress wherever the goal is summarized.
- A zero target displays “Niet ingesteld” and does not cause division by zero or a crash.
- Negative current or target values cannot be saved.
- Edge cases to test: current value zero, current value equal to target, current value greater than target, and a zero target.

### 9.4 Persistence, validation, and rendering

- After a successful save and page reload, tasks, notes, transactions, goals, appointments, and settings remain available.
- Settings default to DD/MM/YYYY and 24-hour time. Users can select YYYY-MM-DD and 12-hour time; each selection persists after reload and is applied consistently throughout the application.
- Changing a date or time display preference changes formatting only and does not change the underlying stored date or time.
- A required blank field cannot be saved and produces a clear Dutch error.
- User text that resembles HTML or JavaScript is displayed as text and is not executed.
- If local storage is unavailable or contains invalid data, the application shows a clear recoverable error state and does not crash.
- Sample data is loaded on first launch, can be edited or deleted normally, and is not automatically reloaded after the user deletes it.
- Deleting a note folder moves its notes to “Overige” without deleting them. Deleting a task group leaves its tasks intact and ungrouped.

### 9.5 Dates, time, and statistics

- Appointment local date and time remain the intended values when saved and displayed in the device's local time zone.
- A nonexistent local appointment time during the transition to summer time is rejected with a request to choose a valid time.
- For an ambiguous local appointment time during the transition to winter time, the user must choose its first or second occurrence.
- Appointment local date and time remain the intended values after the user selects the valid time or occurrence.
- Productivity equals tasks completed within the selected local calendar period that were due within that same period / all tasks due within that period × 100.
- When no tasks are due in the selected period, productivity displays an unavailable state rather than a percentage.
- The active-day streak counts consecutive local calendar days with at least one completed task.
- Week periods start on the configured first day of the week; quarter periods use calendar quarters; year periods run from January 1 through December 31. All use the device's local calendar and time.
- Edge cases to test: zero tasks due; a task completed outside the period when it was due; a task completed within the period when it was due; a missed local calendar day breaking a streak; dates at week, quarter, and year boundaries; a nonexistent appointment time during the summer-time transition; and both occurrences of an ambiguous appointment time during the winter-time transition.

### 9.6 Responsive and browser checks

- Manually check the essential flows at representative desktop and mobile widths.
- Manually check the application in at least two browsers.
- Check that navigation, forms, lists, and calendar controls remain usable at the tested sizes.

## 10. Out of scope

The first version does not include:

- User accounts or passwords.
- Backend services or remote databases.
- Cloud or cross-device synchronization.
- Real bank connections or payments.
- A native mobile application.
- A complex rich-text editor.
- An AI chatbot.
- An online social environment.
- A Help page.
- Yearly recurring tasks.
- Time tracking and time-distribution statistics.

## 11. Quality goals

Velora should be:

- Usable and visually consistent with the supplied screenshots.
- Responsive on desktop and mobile.
- Correct in its calculations and shared data behavior.
- Resilient to invalid input and local storage errors.
- Built from maintainable, understandable HTML, CSS, and JavaScript.
- Tested against the acceptance criteria in this specification.
- Understandable to the student presenting the project.

## 12. Guiding principles

The eight supplied screenshots define the visual reference. This specification defines functionality and behavior. Official course requirements define any additional assessment and documentation obligations. Confirm any new significant project decision before building affected behavior. Do not independently add unapproved features or remove approved requirements.
