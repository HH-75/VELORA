---
name: velora-development
description: Safely develop, maintain, and test the LifyTrack personal productivity application within its approved scope and architecture.
---

# LifyTrack Development

Use this skill when changing LifyTrack application code or its automated tests.

## Before changing code

- Read `AGENTS.md`, `docs/specificatie.md`, and relevant ADRs. Treat the approved version 3 specification and ADR 0006 as the source of truth; ask for owner approval before changing them or adding out-of-scope features.
- Inspect the relevant page, domain, storage, and test modules. Preserve existing behavior and unrelated working-tree changes.
- Implement the nine approved sections: Dashboard, Tasks, Calendar, Notes, Finances, Budgets, Goals, Statistics, and Settings, following `docs/implementation-roadmap.md`. Use semantic HTML, CSS, and vanilla JavaScript; do not install packages or add dependencies without explicit approval.

## Implementation rules

- Keep business rules and validation in small domain modules, separate from DOM rendering and storage access. Page modules receive shared state and a save callback. Keep Calendar task entries derived from task records and summaries derived from their source data.
- Keep interface labels, instructions, validation errors, empty states, and generated user-facing text in Dutch. Keep identifiers, comments, and technical documentation in English.
- Validate all editable record types, imports, and migrations before saving. Transactions and budgets use positive integer euro cents; derive balances and budget use from source transactions.
- Persist through the shared localStorage module. Preserve v1 data and task history during migration. Load sample records only on first launch. On malformed data or read/write failure, report the error and do not silently overwrite saved data.
- Render user-entered values with `textContent` and safe DOM methods. Never place user-controlled content in `innerHTML`, HTML attributes, or executable code.
- Preserve task completion and reopening as separate events; reopening must not erase prior completion history.

## Testing and review

- Add or update focused automated tests for business rules, validation, CRUD, persistence, empty states, and storage failures. Keep at least three independent business rules covered.
- Run `node --test tests/*.test.js`, JavaScript syntax checks, and `git diff --check` for relevant changes.
- Inspect the complete diff and Git status. Do not claim tests or manual browser/device checks that were not run. Manual checks in Chrome, Firefox, and on a real phone remain required before course evaluation.
- At the start of each phase, inspect `git status --short --branch` and preserve unrelated user changes. For an authorized completed phase, commit and push intended changes to the existing repository on the correct branch, then verify the push before reporting success.
- Maintain the existing project worklog with the actual date and time, tools used, main prompt, work completed, verification performed, and issues and solutions. If no worklog can be located, report that and do not create a competing document.
