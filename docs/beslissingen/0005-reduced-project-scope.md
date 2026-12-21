# ADR 0005: Reduced Project Scope

**Status:** Accepted

## Context

The original specification described eight application pages and extensive task, appointment, finance, goal, statistics, and settings functionality. The available course time and the January 2, 2027 evaluation deadline make that breadth a delivery and testing risk. The project must instead prioritize completing and explaining a stable application with CRUD, local persistence, sample data, validation, safe rendering, automated business-rule tests, responsive layout, and required manual checks.

## Decision

Reduce the user-facing application to four main sections: Dashboard, Tasks, Notes, and Finances. Tasks, plain-text notes, and income/expense transactions have CRUD. The Dashboard summarizes shared task, transaction, and existing goal data; it includes task completion controls, upcoming task activities, a monthly financial overview, goal progress when goal data exists, and basic weekly productivity.

Keep the accepted HTML/CSS/vanilla JavaScript and localStorage decisions from ADRs 0001 and 0002. Preserve task completion/reopening events from ADR 0004 and other existing working code, but do not require new user-facing functionality for removed or simplified pages. Do not delete code or image assets as part of the scope reduction.

Automated tests must cover at least three independent business rules. The project must also validate input, safely render user text with textContent, show first-launch sample data, remain responsive, be manually tested in Chrome, Firefox, and on a real phone, and document its implemented standout feature in the root README.md.

## Alternatives considered

- **Keep all eight pages and their original full feature scope:** This preserves the broadest product vision but increases unfinished-work, integration, and test risk before the evaluation.
- **Keep only a task list:** This would reduce implementation effort further but remove useful Notes and Finances CRUD and make the portfolio less representative.
- **Remove all existing supporting code for excluded pages and features:** This might reduce the tree, but risks deleting working code and conflicts with the instruction to preserve it.

## Consequences

- The deliverable is smaller and its required CRUD and business rules can receive more focused testing and manual verification.
- Goal progress and weekly productivity become Dashboard summaries rather than separate pages. Goal management, appointments, budgets, and configurable preferences are not required in the reduced release.
- Existing code for recurring tasks or removed sections may remain in the repository without being part of the user-facing scope.
- The original eight-page reference set remains useful for the visual identity, but only the four reduced sections define required navigation.
- The specification and project guidance must describe the reduced target without claiming that the current eight-route code has already been migrated.
- The accepted technology, local-storage, language, and completion-history decisions remain in force unless a later ADR explicitly supersedes them.
- Broader page and data inventories in ADRs 0001 and 0002 describe the original scope and are historical context; their technology and localStorage decisions remain accepted.
