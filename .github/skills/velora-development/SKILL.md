---
name: velora-development
description: Safely develop, maintain, and test the Velora personal productivity application within its approved scope and architecture.
---

# Velora Development

Use this skill when changing Velora application code or its automated tests.

## Before changing code

- Read `AGENTS.md`, `docs/specificatie.md`, and relevant ADRs. Treat the approved specification as the source of truth; ask for owner approval before changing it or adding features.
- Inspect the relevant page, domain, storage, and test modules. Preserve existing behavior and unrelated working-tree changes.
- Keep the four user-facing sections: Dashboard, Tasks, Notes, and Finances. Use semantic HTML, CSS, and vanilla JavaScript; do not install packages or add dependencies without explicit approval.

## Implementation rules

- Keep business rules and validation in small domain modules, separate from DOM rendering and storage access. Page modules receive shared state and a save callback.
- Keep interface labels, instructions, validation errors, empty states, and generated user-facing text in Dutch. Keep identifiers, comments, and technical documentation in English.
- Validate task, note, and transaction input before saving. Transactions use positive integer euro cents; derive balances from stored transactions.
- Persist through the shared localStorage module. Load sample records only on first launch. On malformed data or read/write failure, report the error and do not silently overwrite saved data.
- Render user-entered values with `textContent` and safe DOM methods. Never place user-controlled content in `innerHTML`, HTML attributes, or executable code.
- Preserve task completion and reopening as separate events; reopening must not erase prior completion history.

## Testing and review

- Add or update focused automated tests for business rules, validation, CRUD, persistence, empty states, and storage failures. Keep at least three independent business rules covered.
- Run `node --test tests/*.test.js`, JavaScript syntax checks, and `git diff --check` for relevant changes.
- Inspect the complete diff and Git status. Do not claim tests or manual browser/device checks that were not run. Manual checks in Chrome, Firefox, and on a real phone remain required before course evaluation.
