# ADR 0013: Reaction Challenge and Daily Puzzle

**Status:** Accepted; backup behavior updated by ADR 0014
**Date:** 2027-01-01

## Context

The project owner approved implementing the two deferred Mini Games alongside the existing Brain Break – Memory Game. The overview should follow the supplied game-card reference while retaining LifyTrack's brand and separate local-only game records. The Memory Game rules, saved results, and existing productivity data must remain compatible.

## Decision

Keep one Mini Games route and show a playable card for Memory Game, Reaction Challenge, and Daily Puzzle. Keep each game's rules, page interactions, and validated persistence separate. Store Reaction Challenge records only in `lifytrack.reactionChallenge.v1` and Daily Puzzle records only in `lifytrack.dailyPuzzle.v1`; preserve Memory Game records in `lifytrack.memoryGame.v1`. Game saves and clears must not modify productivity data or another game's key. The explicit Settings clear-data action removes all three game keys. Backup inclusion and import compatibility are updated by ADR 0014.

Reaction Challenge uses five attempts per session. Each attempt waits a random 1,500–5,000 milliseconds before showing the signal. A click before the signal is a false start and consumes that attempt. Accept at most one result per attempt. Persist completed-session counts, false starts, successful attempts, aggregate reaction time, personal-best reaction, and best session average. Do not count incomplete sessions.

Daily Puzzle selects one item from a bundled, tested 27-puzzle collection deterministically from the user's local calendar date. The finite bank repeats after 27 days. A refresh during the same date keeps both the selected puzzle and progress. Existing history and progress created with the earlier nine-puzzle rotation remain valid and retain their original puzzle. Each puzzle defines accepted answers, a solution, and at most two hints. A correct solve or explicit give-up completes that date once; store whether it was solved so completed-day streaks remain distinct from the correct-answer total. Calculate current and longest streaks from the validated completed-date history. A failed save keeps the last successfully saved state, reports the error, and offers a retry.

Invalid JSON, invalid record shapes, and storage failures must be reported without overwriting existing game or productivity data. Render puzzle text and feedback through safe DOM methods.

## Consequences

- Mini Games presents three available cards and data-derived summary statistics; it does not seed scores.
- The Memory Game keeps its existing gameplay and `lifytrack.memoryGame.v1` record format.
- A false start counts as one of the five reaction attempts. An incomplete reaction session is not saved as completed.
- A daily streak counts completed dates, including a puzzle explicitly given up; correct solves are counted separately.
- Puzzles repeat after the finite 27-item collection cycles. A date deterministically maps to one puzzle, and consecutive calendar dates select different items.
- Local date keys use the browser's local calendar date. No network service, account, or external dependency is introduced.

## Alternatives considered

- **Put all game records in application state:** Rejected because this would alter productivity storage and backup compatibility.
- **Count only correct puzzle solves as completed days:** Rejected because explicitly giving up is an intentional completion action; the separate solved flag keeps streaks and correct answers honest.
- **Persist incomplete reaction sessions:** Rejected because only complete five-attempt sessions contribute to personal statistics.
- **Use a remote daily-puzzle service:** Rejected because LifyTrack is local-only and the bounded bundled puzzle set is sufficient for this scope.
