# LifyTrack

LifyTrack is a Dutch-language personal productivity application built with semantic HTML, CSS, vanilla JavaScript, and browser `localStorage`.

**Take control. Track your life.**

The approved scope is defined in [docs/specificatie.md](docs/specificatie.md), and grouped implementation phases are in [docs/implementation-roadmap.md](docs/implementation-roadmap.md). Accepted architecture decisions are in [docs/beslissingen/](docs/beslissingen/).

## Current implementation

- **Dashboard:** Shows a time-sensitive greeting, local date, task search, data-derived notifications, today's task completion controls and task/appointment schedule, a navigable Monday-first mini calendar, upcoming tasks, current-month budget and category expense summaries, goal progress with stored units, and Monday–Sunday productivity. Dashboard summaries use shared application data; search and notifications do not persist derived data.
- **Tasks & Planning:** Manage tasks and task groups, track weekly completion progress, and plan by day, week, or month. The page includes a chronological task/appointment timeline, appointment create/edit/delete controls, priority and recurrence controls, and completion/reopening history.
- **Notes:** Create, edit, delete, pin, search, and organize notes in folders. Browse as a list or grid; format text, headings and lists, add safe links, and manage checklists. Existing notes remain compatible and folder deletion preserves their notes.
- **Finances:** Manage income, expenses, transactions, overall and category-specific monthly budgets. Filter transactions by month, type, and category; derive monthly/all-time totals, category spending, budget progress, and a six-month trend from source records.
- **Goals:** Create and manage goals with category filters, search, deadlines, status, and progress tracking. Euro-denominated goals also support confirmed deposits and withdrawals with validated integer-cent transaction history; withdrawing below target returns a completed goal to in-progress.
- **Mini Games:** Browse and play Brain Break – Memory Game, five-attempt Reaction Challenge, and a deterministic local-date Daily Puzzle. Each game has isolated validated localStorage records; daily progress and streaks persist across reloads. The finite 27-puzzle bank cycles deterministically, and the previous nine-puzzle progress format remains compatible.
- **Settings:** Save date and time formats, planning week start, and display density. Export a versioned backup containing productivity data and all Mini Games records, validate and confirm imports, and clear local data with confirmation and clear feedback. Older productivity-only backups remain importable without replacing game records.

The app exposes seven hash-based destinations: Dashboard, Tasks & Planning, Notes, Finances (including budgets), Goals, Mini Games, and Settings. All seven pages are implemented. There are no standalone Calendar or Statistics pages. Shared appointment records appear in Dashboard and Tasks & Planning schedules and can be managed from Tasks & Planning. Calendar-event derivation and productivity calculations remain shared domain logic; Dashboard financial summaries and charts remain available. Mini Games scores use `lifytrack.memoryGame.v1`, `lifytrack.reactionChallenge.v1`, and `lifytrack.dailyPuzzle.v1`, separate from productivity state. Versioned backups include the three game records without changing their storage keys; legacy productivity-only backups preserve current game records on import. The explicit Settings clear-data action removes all three game keys. The app has no backend, package manifest, framework, or external runtime dependency. Removable sample records are loaded on first launch. The supplied LifyTrack logo and app icon, prior page-reference images, and mountain background are in `images/`.

## Approved expansion target

The approved and implemented target contains seven destinations: Dashboard, Tasks, Notes, Finances (including budgets), Goals, Mini Games, and Settings. Calendar activity and statistics remain embedded in the relevant pages rather than appearing as standalone destinations. All three approved Mini Games are playable; further games require a separate scope decision.

## Standout feature

Task completion and reopening are recorded as separate events. Reopening does not erase earlier completion history. The Dashboard's weekly productivity overview counts each distinct task occurrence at most once, and only when it was due and completed within that week.

Brain Break offers a short memory game with validated matching rules and a personal best that persists independently from application records.

Reaction Challenge records five-attempt sessions and rejects false starts from its reaction-time results. Daily Puzzle keeps the same challenge and saved progress for a user's local date, with completion streaks derived from the completed-day history. Puzzle writes are not counted as saved until storage succeeds, with a retry action after write failures.

## Setup and checks

There is no install or build step. Because the app uses JavaScript modules, preview it from a local HTTP server serving the project root, then open the server's `index.html` URL. If Python 3 is available, this built-in server command can be run from the project root:

```text
python -m http.server 8000
```

Then open `http://localhost:8000`. No server package is included in this repository.

LifyTrack stores data in this browser's `localStorage`, scoped to the exact origin and browser profile. Localhost and a Netlify deployment (including different ports, domains, or preview URLs) have separate data; use Settings to export and import a backup when moving between them. Private browsing or browser settings that clear site data can also remove local data.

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
LifyTrack/
├── .gitignore
├── AGENTS.md
├── README.md
├── index.html
├── css/
│   ├── styles.css
│   ├── tasks.css
│   ├── goals.css
│   └── mini-games.css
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
│       ├── 0009-notes-folders-and-formatting.md
│       ├── 0010-lifytrack-rebrand.md
│       ├── 0011-appointment-management-and-sample-cleanup.md
│       ├── 0012-mini-games-memory-game.md
│       ├── 0013-reaction-challenge-and-daily-puzzle.md
│       └── 0014-versioned-complete-backups.md
├── images/
│   ├── LifyTrack-logo.png
│   ├── LifyTrack-app-icon.png
│   ├── background pic/
│   │   └── Paarse zonsondergang boven besneeuwde bergen.png
│   └── example picture's/ (six supplied historical page references)
├── js/
│   ├── app.js
│   ├── router.js
│   ├── storage.js
│   ├── memoryGameStorage.js
│   ├── reactionChallengeStorage.js
│   ├── dailyPuzzleStorage.js
│   ├── backup.js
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
│   │   ├── memoryGame.js
│   │   ├── reactionChallenge.js
│   │   ├── dailyPuzzle.js
│   │   ├── notes.js
│   │   ├── settings.js
│   │   ├── statistics.js
│   │   ├── taskGroups.js
│   │   └── tasks.js
│   └── pages/
│       ├── dashboard.js
│       ├── finances.js
│       ├── goals.js
│       ├── miniGames.js
│       ├── memoryGame.js
│       ├── reactionChallenge.js
│       ├── dailyPuzzle.js
│       ├── notes.js
│       ├── settings.js
│       └── tasks.js
└── tests/
    ├── backup.test.js
    ├── appointments.test.js
    ├── calendar.test.js
    ├── calculations.test.js
    ├── dashboard.test.js
    ├── finances.test.js
    ├── goals.test.js
    ├── memoryGame.test.js
    ├── reactionChallenge.test.js
    ├── dailyPuzzle.test.js
    ├── notes.test.js
    ├── router.test.js
    ├── settings.test.js
    ├── statistics.test.js
    ├── storage.test.js
    ├── task-groups.test.js
    └── tasks.test.js
```
