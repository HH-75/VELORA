# ADR 0007: Seven-Page Application Scope

**Status:** Superseded in part by ADR 0008, ADR 0011, and ADR 0012
**Date:** 2026-12-28

## Context

This decision records the seven-destination structure approved at the time. Its removal of standalone Calendar and Statistics pages and its data-preservation requirements remain in force; ADR 0008 supersedes the destination count and combines Budgets with Finances.

ADR 0006 approved a nine-section target that included standalone Calendar and Statistics pages. The project owner has since approved removing these two destinations. The Calendar page contained a distinct calendar/appointment interface, while the Statistics route did not have a dedicated renderer. Calendar events, date planning, productivity, and finance summaries are already derived from shared records and are used by the remaining pages.

The scope change must not alter storage, migrate or discard existing records, remove useful shared calculations, or change the Dashboard mini-calendar and Tasks & Planning's day/week/month views.

## Decision

The approved application structure contains seven hash-based destinations, in order: Dashboard, Tasks, Notes, Finances, Budgets, Goals, and Settings.

Remove the standalone Calendar page, route, sidebar entry, icon symbol, and CSS used exclusively by that page. Remove the Statistics route and sidebar entry; it has no standalone page renderer. Unknown or removed route hashes continue to use the router's safe Dashboard fallback.

Retain the Dashboard mini-calendar, Tasks & Planning's day/week/month planning, shared calendar-event derivation, appointment records and domain validation, productivity calculations, Dashboard financial charts, and finance/budget/goal source data. Do not change the storage schema or existing user data. Keep derived calculations in the relevant sections rather than adding a standalone Statistics destination.

Update the specification, roadmap, project guidance, README, route tests, and this decision record to reflect the seven-page target. The owner explicitly approved removing the Calendar and Statistics reference screenshots and replacing the previous Finance reference with the combined Finance design. Preserve that approved image state; do not restore or delete any images.

## Consequences

- Dashboard and Tasks & Planning continue to display derived task and appointment activity; their behavior does not depend on the removed page.
- Stored appointment records and shared appointment domain logic remain intact. Appointment management was initially deferred and is now implemented under ADR 0011.
- `js/domain/statistics.js` remains because productivity calculations are used by Dashboard and Tasks & Planning.
- Existing local data remains valid without a migration or storage write.
- The current reference set contains six page images, including the owner-provided combined Finance design.

## Alternatives considered

- **Keep the nine-page target:** Rejected because the project owner approved a seven-page application.
- **Delete all calendar and statistics domain logic:** Rejected because Dashboard, Tasks & Planning, and finance summaries still depend on shared data and calculations.
- **Move appointment CRUD into another page as part of this change:** Deferred; this scope change removes standalone destinations and does not redesign the remaining pages.
