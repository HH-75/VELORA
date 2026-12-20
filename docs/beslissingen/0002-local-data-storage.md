# ADR 0002: Local Data Storage

**Status:** Accepted

## Context

Velora stores tasks, task groups and occurrences, notes and folders, transactions, budgets, goals, appointments, and settings. The finalized specification requires browser `localStorage` only and excludes a backend, remote database, accounts, and cloud synchronization. The project is intended to remain manageable for a student portfolio.

## Decision

Persist Velora data in the browser's `localStorage`. Keep stored records consistent across application pages and handle unavailable storage or invalid stored data gracefully. Store monetary amounts as integer cents. Store and interpret appointment date and time according to the device's local time as defined by the specification.

## Alternatives considered

- **A backend or remote database:** This would support remote persistence or multi-device access, but those capabilities are explicitly out of scope and require infrastructure beyond this project.
- **A browser database such as IndexedDB:** It offers a different local persistence model, but the specification explicitly selects `localStorage`.
- **In-memory-only data:** It avoids persistence handling, but would lose user data when the application is reloaded and would fail the specification.

## Consequences

- Data remains local to the browser and is available after reload while the browser retains the site's storage.
- There is no cross-device synchronization, online backup, or account-based recovery.
- Browser storage can be unavailable, cleared, or contain invalid data. The application must report and handle these cases without crashing.
- Data design and access should be centralized enough to keep the same record consistent across Dashboard, Tasks & Planning, Calendar, and other relevant views.
