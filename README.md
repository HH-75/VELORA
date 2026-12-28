# Velora

Velora is a Dutch-language personal productivity application built with semantic HTML, CSS, vanilla JavaScript, and browser `localStorage`. The approved target scope is defined in [docs/specificatie.md](docs/specificatie.md), and grouped implementation phases are in [docs/implementation-roadmap.md](docs/implementation-roadmap.md). Accepted architecture decisions are in [docs/beslissingen/](docs/beslissingen/).

## Current implementation

- **Dashboard:** Shows a time-sensitive greeting, local date, task search, data-derived notifications, today's task completion controls and task/appointment schedule, a navigable Monday-first mini calendar, upcoming tasks, current-month budget and category expense summaries, goal progress with stored units, and Monday–Sunday productivity. Dashboard summaries use shared application data; search and notifications do not persist derived data.
- **Tasks & Planning:** Manage tasks and task groups, track weekly completion progress, and plan by day, week, or month. The page includes a chronological task/appointment timeline, priority and recurrence controls, and completion/reopening history.
- **Notes:** Create, edit, delete, pin, search, and organize notes in folders. Browse as a list or grid; format text, headings and lists, add safe links, and manage checklists. Existing notes remain compatible and folder deletion preserves their notes.
- **Finances:** Manage income, expenses, transactions, overall and category-specific monthly budgets. Filter transactions by month, type, and category; derive monthly/all-time totals, category spending, budget progress, and a six-month trend from source records.
- **Settings:** Configure date and time formats, planning week start, and display density. Export, validate and confirm imports, and clear local data with confirmation.

The app exposes six hash-based destinations. Dashboard, Tasks & Planning, Notes, combined Finances and Budgets, and Settings are implemented; Goals currently shows a placeholder. There are no standalone Calendar or Statistics pages. Shared appointment records remain intact and appear in Dashboard and Tasks & Planning schedules, but appointment create/edit/delete controls are not currently exposed. Calendar-event derivation and productivity calculations remain shared domain logic; Dashboard financial summaries and charts remain available. The app has no backend, package manifest, framework, or external runtime dependency. Removable sample records are loaded on first launch. The provided primary logo, square app icon, reference screenshots, and mountain background are in `images/`.

## Approved expansion target

The approved target contains six destinations: Dashboard, Tasks, Notes, Finances (including budgets), Goals, and Settings. Goals remains unfinished. Calendar activity and statistics remain embedded in the relevant pages rather than appearing as standalone destinations. The roadmap sequences remaining implementation and testing while preserving existing local data and behavior.

## Standout feature

Task completion and reopening are recorded as separate events. Reopening does not erase earlier completion history. The Dashboard's weekly productivity overview counts each distinct task occurrence at most once, and only when it was due and completed within that week.

## Setup and checks

There is no install or build step. Because the app uses JavaScript modules, preview it from a local HTTP server serving the project root, then open the server's `index.html` URL. If Python 3 is available, this built-in server command can be run from the project root:

```text
python -m http.server 8000
```

Then open `http://localhost:8000`. No server package is included in this repository.

Run the automated test suite with Node.js:

```text
node --test tests/*.test.js
```

To check JavaScript syntax from PowerShell:

```powershell
Get-ChildItem js,tests -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

## AI use and review

AI assistance was used during specification analysis, architecture planning, drafting and revising application code, tests, and project documentation. Changes were checked against the approved specification and project conventions, including domain/UI separation and safe text rendering. Automated suite totals are recorded in the worklog; JavaScript syntax checks and an isolated browser preview are run for page changes. These checks do not replace manual review in Chrome, Firefox, or on a real phone.

## Outstanding course checks

Manual testing of essential flows in Chrome, Firefox, and on a real phone has not yet been recorded. No claim of manual browser or device verification is made here. Complete and record those checks before course evaluation.

## Project map

```text
Velora/
├── .gitignore
├── AGENTS.md
├── README.md
├── index.html
├── css/
│   ├── styles.css
│   └── tasks.css
├── docs/
│   ├── specificatie.md
│   ├── implementation-roadmap.md
│   ├── worklog.md
│   └── beslissingen/
│       ├── 0001-technology-and-architecture.md
│       ├── 0002-local-data-storage.md
│       ├── 0003-language-and-project-conventions.md
│       ├── 0004-task-completion-history.md
│       ├── 0005-reduced-project-scope.md
│       ├── 0006-expanded-application-scope.md
│       ├── 0007-seven-page-application-scope.md
│       ├── 0008-combined-finances-and-budgets.md
│       └── 0009-notes-folders-and-formatting.md
├── images/
│   ├── Velora-logo.png
│   ├── Velora-logo1.png
│   ├── Velora-app-icon.png
│   ├── background pic/
│   │   └── Paarse zonsondergang boven besneeuwde bergen.png
│   └── example picture's/
│       ├── Velora Doelen & Voortgang Dashboard.png
│       ├── Velora Finance Dashboard in Purple Glow.png
│       ├── Velora Instellingen in neonpaars.png
│       ├── Velora Notities in paarse schemering.png
│       ├── Velora Taken en Planning Dashboard.png
│       └── Velora-dashboard in paarse nachtstijl.png
├── js/
│   ├── app.js
│   ├── router.js
│   ├── storage.js
│   ├── ui.js
│   ├── data/
│   │   └── sampleData.js
│   ├── domain/
│   │   ├── appointments.js
│   │   ├── calendar.js
│   │   ├── dashboard.js
│   │   ├── dates.js
│   │   ├── finances.js
│   │   ├── goals.js
│   │   ├── notes.js
│   │   ├── settings.js
│   │   ├── statistics.js
│   │   └── tasks.js
│   └── pages/
│       ├── dashboard.js
│       ├── finances.js
│       ├── notes.js
│       ├── settings.js
│       └── tasks.js
└── tests/
    ├── appointments.test.js
    ├── calendar.test.js
    ├── calculations.test.js
    ├── dashboard.test.js
    ├── finances.test.js
    ├── notes.test.js
    ├── router.test.js
    ├── settings.test.js
    ├── statistics.test.js
    ├── storage.test.js
    └── tasks.test.js
```
