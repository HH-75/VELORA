# ADR 0004: Task Completion History

**Status:** Accepted

## Context

Task occurrences can be completed and reopened from more than one page. Productivity is calculated from occurrences completed within a selected local calendar period and due in that same period. If reopening overwrites a completion flag, the history needed for accurate period statistics is lost.

## Decision

Store completion and reopening actions as separate task occurrence events. Each event has a unique ID, task occurrence ID, action, timestamp, and local date. The latest event determines the occurrence's current state. Reopening appends an event and does not delete earlier completion events.

Productivity counts distinct task occurrences with at least one completion event in the selected period and a due date in that same period. Each occurrence counts at most once per period, regardless of how many completion events it has.

## Alternatives considered

- **Store only a completed Boolean:** Simple for the current UI, but reopening would erase the completion information needed for historical productivity.
- **Store only a latest completion timestamp:** This cannot preserve multiple completion and reopening actions or reconstruct occurrence state history.
- **Count every completion event as a completed task:** This could count one occurrence multiple times and produce productivity above 100%.

## Consequences

- Current task state is derived from the latest event for an occurrence, while previous events remain available for statistics.
- Productivity can be calculated from actual occurrence events and counts each occurrence at most once per period.
- Event storage grows as users complete and reopen tasks; the dataset is local to the browser and remains within this project's `localStorage` scope.
- Task occurrence IDs must remain stable so events continue to refer to the correct occurrence when recurring task rules change.
