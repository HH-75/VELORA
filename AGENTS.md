# Velora Project Guidance

## Purpose and source of truth

Velora is a personal life-planning web application for tasks and planning, notes, finances, goals, calendar appointments, statistics, and settings. The finalized functional and visual requirements are in [`docs/specificatie.md`](docs/specificatie.md), version 1.4. Read it before planning or changing the application. The eight screenshots in `example picture's/` are the visual references. Use the existing landscape image in `background pic/` as specified.

Do not invent features or change, reinterpret, or remove requirements from the specification without the project owner's approval. Do not modify the specification without approval.

## Current project structure

The current project structure is:

```text
Velora/
├── .git/                                      # Git repository metadata
├── .gitignore
├── AGENTS.md
├── Velora-logo.png
├── background pic/
│   └── Paarse zonsondergang boven besneeuwde bergen.png
├── css/
│   └── styles.css
├── docs/
│   ├── beslissingen/
│   │   ├── 0001-technology-and-architecture.md
│   │   ├── 0002-local-data-storage.md
│   │   └── 0003-language-and-project-conventions.md
│   └── specificatie.md
├── index.html
├── js/
│   ├── app.js
│   ├── router.js
│   └── ui.js
└── example picture's/
    ├── Velora Doelen & Voortgang Dashboard.png
    ├── Velora financiële dashboard in neonstijl.png
    ├── Velora Instellingen in neonpaars.png
    ├── Velora kalender in paarse bergzonsondergang.png
    ├── Velora Notities in paarse schemering.png
    ├── Velora Statistieken Dashboard.png
    ├── Velora Taken en Planning Dashboard.png
    └── Velora-dashboard in paarse nachtstijl.png
```

The application currently contains only its HTML/CSS/JavaScript foundation. Hash-based routing is implemented in `js/router.js`; all eight routes currently display placeholder views. There is no package manifest.

## Technology and scope

- Build the application with semantic HTML, CSS, and vanilla JavaScript.
- Store application data in browser `localStorage` only.
- Do not add a backend, remote database, user accounts, bank integrations, or cloud synchronization.
- Avoid external dependencies and do not install packages without explicit approval.
- Keep the implementation understandable and realistic for a student portfolio.
- Preserve the eight specified pages and implement only features established by the specification.

## Language and project conventions

- The application UI is Dutch and has no language preference.
- Write technical documentation in English.
- Use English for source code, identifiers, filenames, and comments.
- Follow the existing specification for data behavior, date and time formats, visual design, and interaction scope.
- Keep names descriptive and consistent; prefer small, readable units of behavior over large coupled sections.

## Code organization and safety

- The current foundation separates app startup (`js/app.js`), hash-based route handling (`js/router.js`), DOM rendering (`js/ui.js`), and styling (`css/styles.css`).
- Domain logic and a shared storage module do not exist yet. As features are implemented, keep business rules (calculations, validation, and data rules) in independently testable domain functions, separate from DOM rendering and user-interface event handling. Route page UI through shared storage rather than giving page rendering direct storage responsibilities.
- Keep business rules independently testable. The specification requires at least three independently testable business rules.
- Render user-provided content as text with `textContent`. Do not treat user input as HTML or executable JavaScript.
- Validate user input before saving and show clear error messages in Dutch.
- Handle unavailable or invalid `localStorage` gracefully. Storage failures or malformed data must not crash the application; communicate the issue clearly and preserve the current screen where possible.
- Keep shared records consistent across pages. Do not duplicate tasks or appointments when presenting them in multiple views.

## Testing expectations

Test against the acceptance criteria and edge cases in `docs/specificatie.md`. Include tests for at least three business rules, such as money calculations, goal progress, and recurring-task occurrence behavior. Also verify persistence, validation, safe text rendering, local date/time behavior, and storage failure handling. Manually check essential flows at representative desktop and mobile widths and in at least two browsers.

## Git workflow

Before committing, inspect the working tree and the complete diff so unrelated or user-owned changes are not included. Run the relevant tests and checks, then inspect the resulting status and diff again. Commit only the intended changes after the checks pass. Never discard or overwrite unrelated existing changes.

## Restrictions

- Do not invent features or make significant product decisions on the owner's behalf.
- Do not modify `docs/specificatie.md` without approval.
- Do not add a Help page, backend, accounts, cloud sync, bank connection, time tracking, complex rich-text editor, or other out-of-scope feature.
- Do not replace or supplement the provided landscape image with an image from another source.
