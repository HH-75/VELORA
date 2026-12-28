# ADR 0008: Combined Finances and Budgets

**Status:** Accepted
**Date:** 2026-12-28

## Context

The project owner approved merging the existing Finance and Budget destinations into one page matching the supplied combined Finance reference. The Budget route was only a placeholder, while transaction and budget records were already stored separately in the validated v2 application state. Overall monthly budgets were already used by Dashboard calculations.

The change must preserve all transaction and budget records, keep the existing storage schema and localStorage path, and retain Dashboard finance summaries and all shared calculations. The supplied replacement Finance reference image is owner-provided and must remain untouched.

## Decision

Velora has six hash-based destinations: Dashboard, Tasks, Notes, Finances (including budgets), Goals, and Settings. Finances provides Overview, Transactions, and Budgets tabs. It supports transaction CRUD and period/type/category filtering; budget CRUD for overall and category-specific monthly limits; monthly and all-time transaction totals; expense-category summaries; monthly budget progress; and a six-month income/expense trend derived from stored source records.

Keep transaction amounts as positive safe integer cents. Budget spending is derived from expense transactions for the same month and, when category-scoped, the exact same category. Allow at most one overall budget and one budget per category for each month when creating or changing a budget's scope. Do not persist calculated totals or progress. The existing overall budget record format remains valid; a missing or null category continues to mean an overall budget.

Remove the separate Budget sidebar link and route. An old `#/budgets` hash is treated as an unknown route and uses the existing Dashboard fallback. Do not delete the `budgets` state collection, change storage validation, migrate data, or modify any image.

## Consequences

- Finance and Dashboard share existing transaction and budget state; Dashboard monthly calculations continue to use an overall budget rather than a category-specific limit.
- Budget edits and deletes use the existing shared save callback. Transaction and budget CRUD remain validated by domain functions before persistence.
- Expense category calculations are shared between the Dashboard and Finance page.
- Goals remains the only unfinished page; Calendar and Statistics remain embedded/shared functionality rather than standalone destinations.
- The target structure and README status must describe six destinations and one combined Finance workflow.

## Alternatives considered

- **Keep the Budget route as a separate destination:** Rejected because the owner approved one unified Finance page.
- **Remove stored budget records or change the storage schema:** Rejected because the current state already validates and preserves budget records; no migration is needed.
- **Duplicate budget logic in the page renderer:** Rejected because calculation and validation belong in the shared finance domain module.
