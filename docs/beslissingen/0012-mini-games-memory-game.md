# ADR 0012: Mini Games and Brain Break Memory Game

**Status:** Accepted; scope expanded by ADR 0013 and backup behavior updated by ADR 0014
**Date:** 2027-01-01

## Context

The project owner approved a Mini Games destination for short breaks while preserving LifyTrack's existing pages, visual identity, and productivity data. The page should be extensible for future games but implement only Brain Break – Memory Game now.

The existing application state and storage module validate the versioned productivity data. Game records have a separate lifecycle and should not expand, migrate, or rewrite that state.

## Decision

Add a `mini-games` hash route and sidebar destination labelled “Mini Games”. The page title is “Brain Break”; it contains a game selector with Memory Game playable and Reaction Challenge and Daily Puzzle disabled as “Binnenkort”.

Implement Memory Game with twelve shuffled cards forming six pairs. A player may reveal up to two unmatched cards in one turn. Matching cards stay revealed, mismatches turn back after a short delay, and invalid flips do not change game state. Start the timer at the first flip, count each pair attempt, show progress and completion feedback, and allow a new shuffled round. Keep the controls keyboard-accessible, responsive, and compatible with reduced-motion preferences.

Keep game rules in `js/domain/memoryGame.js`, Memory Game rendering in `js/pages/memoryGame.js`, the overview in `js/pages/miniGames.js`, and persistence in `js/memoryGameStorage.js`. Store validated completed-game statistics and personal best only under `lifytrack.memoryGame.v1`. Do not alter existing application storage keys, schemas, or records. Invalid saved game records must be reported and preserved, not silently replaced. Do not seed fake player records.

## Consequences

- The approved navigation now has seven destinations. Settings remains visually separated as a utility destination.
- Mini Games is separate from productivity state and does not change application-data migration. At the time of this decision its records were excluded from backups; later complete-backup behavior is recorded in ADR 0014. Records are removed by the explicit Settings clear-data action.
- Reaction Challenge and Daily Puzzle were initially deferred; their later implementation is recorded in ADR 0013.
- Timer and mismatch-delay work is cleaned up when navigating away from the page.

## Alternatives considered

- **Put scores in the application state:** Rejected because the game has an independent record lifecycle and must not change existing productivity data.
- **Implement all games shown in the reference:** Rejected because only the Memory Game is approved for implementation now.
- **Persist a full move history:** Rejected because the requested personal best and compact aggregate statistics need no per-move record.
