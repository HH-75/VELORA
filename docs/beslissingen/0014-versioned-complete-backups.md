# ADR 0014: Versioned Complete LifyTrack Backups

**Status:** Accepted  
**Date:** 2027-01-02

## Context

Settings previously exported only the shared productivity state, even though Memory Game, Reaction Challenge, and Daily Puzzle records live in separate validated localStorage keys. This made an exported LifyTrack backup incomplete and could lead users to believe their game records were included.

## Decision

Export a versioned JSON envelope with `backupVersion: 1`, the validated productivity state, and validated records for all three Mini Games. Keep the existing productivity and game storage keys and schemas unchanged.

Continue accepting existing productivity-only JSON backups. Importing one replaces only productivity state and leaves the current Mini Games records untouched. Before asking for confirmation or writing any data, validate the complete imported productivity state and all three game record objects. An invalid backup must not write to any existing key. For a valid complete backup, preserve previous game records if a subsequent write fails; report explicitly if rollback itself fails.

## Consequences

- Settings describes the full backup scope and distinguishes complete backups from older productivity-only files.
- Complete exports can be restored across browser profiles without combining unrelated storage keys.
- Game data remains isolated during normal gameplay; only the explicit, confirmed full-backup import replaces all three game records.
- Existing productivity-only files remain compatible and do not clear or replace current game records.
- There is no localStorage transaction across multiple keys. Import validates before writes and restores successfully written game keys on a later write failure; rollback failures are reported rather than hidden.

## Alternatives considered

- **Continue excluding game records:** Rejected because the export would remain incomplete and its scope easy to misunderstand.
- **Move all records into the productivity state:** Rejected because it would change established schemas and storage keys and require a risky migration.
- **Reject old productivity-only backups:** Rejected because it would unnecessarily break existing user backup files.
