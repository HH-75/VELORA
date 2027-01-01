# LifyTrack Project Guidance

## Purpose and source of truth

LifyTrack is a Dutch-language personal productivity application with seven approved destinations: Dashboard, Tasks, Notes, Finances (including budgets), Goals, Mini Games, and Settings. The approved requirements are in [docs/specificatie.md](docs/specificatie.md), version 5.6. The grouped development phases are in [docs/implementation-roadmap.md](docs/implementation-roadmap.md), and accepted decisions are in [docs/beslissingen/](docs/beslissingen/). Read them before changing the application.

The supplied LifyTrack logo and app icon, existing reference screenshots, and mountain background are in [images/](images/). Preserve the assets and dark navy/purple visual identity. Do not invent features or modify the approved specification without the project owner's approval.

## Current project structure

```text
LifyTrack/ (Git metadata omitted)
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
│   └── example picture's/ (six preserved historical page references)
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

The app exposes seven approved hash-based routes: Dashboard, Tasks & Planning, Notes, Finances (including budgets), Goals, Mini Games, and Settings. All seven pages are implemented. Calendar activity is shared by Dashboard and Tasks & Planning; there is no standalone Calendar or Statistics page. Each Mini Game has separate validated localStorage records and must not change productivity state or the existing Memory Game records. Preserve shared calendar, appointment, finance, productivity, and approved game behavior and all stored data. The repository has no package manifest or build step. Some domain modules and sample fields remain from earlier scope; inspect and reuse them only when they satisfy the current specification.

## Technology, language, and scope

- Use semantic HTML, CSS, and vanilla JavaScript. Do not add a framework or dependency; install packages only with explicit project-owner approval.
- Store application data in browser `localStorage` only. Do not add a backend, accounts, remote database, bank integration, or cloud sync.
- Keep all interface labels, instructions, validation messages, empty states, and generated user-facing text in Dutch. User-entered content may be in any language.
- Keep documentation, code, identifiers, filenames, and comments in English.
- Preserve the LifyTrack brand, supplied logo, dark navy/purple/magenta design, and existing reference imagery.
- The Dashboard derives task, calendar, productivity, financial, budget, and goal summaries from shared state. Tasks & Planning retains day, week, and month planning. Editable sections use page modules and domain logic for CRUD. Each Mini Game uses its own rules and validated storage adapter.
- Implement the approved seven-destination target in the phases in `docs/implementation-roadmap.md`. Do not add capabilities outside the approved specification without owner approval.

## Architecture and safety

- Keep domain/business logic separate from DOM rendering and storage access. Keep modules small and understandable for the student.
- Preserve hash navigation in `js/router.js`; productivity page modules receive application state and the save callback rather than owning persistence. Mini Games receives its dedicated record-storage adapter and must not write to productivity storage.
- Render user-entered content as text with `textContent`. Never use `innerHTML` for user-controlled content.
- Validate all editable record types and imported/migrated state before saving and display clear Dutch errors.
- Keep productivity and each Mini Game in their existing separate keys. Settings exports a versioned complete backup, validates all sections before import, and accepts older productivity-only backups without changing game records.
- Store transaction values as positive integer cents and derive balances from stored transactions.
- Store task completion and reopening as separate events; reopening must not delete earlier completion history.
- Load removable sample data on first launch and do not reload it automatically after records are deleted.
- Validate stored state and individual records. On malformed data or storage failure, report the error and do not silently overwrite the saved data.

## Testing and course readiness

- Maintain automated coverage for at least three independent business rules.
- Run the built-in tests with `node --test tests/*.test.js`; do not install packages for testing.
- Run JavaScript syntax checks and `git diff --check` for relevant changes.
- Add or update tests for each section's business rules, CRUD, persistence, validation, migration, import/export, empty states, and storage failure behavior as features change.
- Manual checks in Chrome, Firefox, and on a real phone remain necessary before course evaluation. Record results; automated tests do not replace them.
- Keep README.md's implementation status and standout-feature description accurate. Disclose AI assistance and do not claim unperformed checks.

## Git workflow and restrictions

At the start of each phase, inspect `git status --short --branch` and preserve unrelated user changes. Before committing, review the complete diff, run relevant checks, then inspect status and diff again. Commit only intended changes, push the completed phase to the existing repository on the correct branch, and verify the push succeeded before reporting success.

Maintain the existing project worklog by recording the actual date and time, tools used, main prompt, work completed, verification performed, and issues and solutions. Locate the existing worklog before editing; if none can be located, report that fact and do not create a competing document.

Do not add unapproved features, modify `docs/specificatie.md` without approval, replace or supplement the provided imagery, or change the visual identity.
