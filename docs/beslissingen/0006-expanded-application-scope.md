# ADR 0006: Expanded Application Scope

**Status:** Superseded in part by ADR 0007

This decision's nine-section target and standalone Calendar/Statistics destinations are superseded. Its technology, local-storage, data-preservation, and shared-domain principles remain in force.

## Context

ADR 0005 reduced Velora to four user-facing sections to prioritize a stable student portfolio deliverable. The project owner has now approved preparing the application for a broader personal productivity scope. The current implementation still has four routes; some appointment, budget, goal, recurrence, and preference data or domain logic remains, but those records do not constitute complete user-facing features.

The expansion must retain the existing vanilla JavaScript architecture, local-only storage, Dutch interface, task completion history, visual identity, and student-explainable scope. Existing user data must survive the transition.

## Decision

The approved target scope contains nine sections: Dashboard, Tasks, Calendar, Notes, Finances, Budgets, Goals, Statistics, and Settings. Their navigation, interactions, data rules, and acceptance criteria are defined in `docs/specificatie.md`. Development must follow the grouped phases and phase-specific verification in `docs/implementation-roadmap.md`.

Continue using semantic HTML, CSS, vanilla JavaScript ES modules, hash navigation, domain/page separation, and browser `localStorage`. Do not add a framework, backend, account system, remote database, bank connection, payment execution, or cloud sync.

Preserve all existing v1 records, task occurrence IDs, completion/reopening events, sample-data state, and supported settings through a validated migration. Do not remove the old value until migrated data has passed validation and is safely written. Keep derived summaries out of persistent storage.

Calendar task entries derive from task records; they are not duplicated as separate events. Appointments remain separate records. Budget calculations derive from expense transactions. Goal progress remains explicitly user-updated rather than inferred. Weekly productivity remains Monday through Sunday even if the Calendar week-start preference differs.

## Alternatives considered

- **Keep the four-section scope from ADR 0005:** This minimizes delivery risk but does not meet the newly approved product direction.
- **Restore all earlier page concepts as originally envisioned:** Existing source fields and screenshots are incomplete and do not define reliable modern interactions or data behavior.
- **Adopt a framework or remote services:** These would increase dependencies and conflict with the project's student-friendly vanilla and local-only architecture.
- **Replace the current data model wholesale:** This risks losing tasks, notes, transactions, completion history, and user-maintained data.

## Consequences

- ADR 0005 remains as the historical rationale for the earlier reduced release; this decision supersedes it only for the target user-facing scope. ADRs 0001–0004 remain in force except where this ADR and the version 3 specification explicitly define expanded behavior.
- The target is larger and must be delivered in increments with tests and manual verification at each phase.
- Appointment, budget, goal, recurrence, and settings code must be inspected and reused only where it matches the version 3 acceptance criteria.
- A schema migration, cross-section record relationships, and new routes increase compatibility and testing requirements.
- The README must distinguish the approved target from functionality that is actually implemented.
