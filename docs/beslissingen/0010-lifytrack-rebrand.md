# ADR 0010: LifyTrack rebrand

**Status:** Accepted
**Date:** 2027-01-01

## Context

The project owner renamed the application from Velora to LifyTrack and supplied an exact transparent LifyTrack logo. The existing dark navy/purple visual identity, completed pages, and browser-stored user data must remain intact.

## Decision

Use the supplied image byte-for-byte as `images/LifyTrack-logo.png`. Use a square crop of the supplied logo's calendar/check symbol for `images/LifyTrack-app-icon.png`; do not redraw or substitute the mark. The logo is presented on a light, rounded plate so its dark wordmark remains legible against the existing dark sidebar.

Update active interface copy, browser metadata, settings data-export naming, and current project guidance to LifyTrack. Retain the existing hash routes, application behavior, and architecture. Do not change `velora.applicationData.v1` or `velora.applicationData.v2`, stored schemas, or stored records; these identifiers are compatibility-critical. Keep dated decision records, past worklog entries, and supplied historical reference-image filenames as historical artifacts.

## Consequences

- The new brand appears in the shared shell, application metadata, icons, settings messages, and first-launch sample-note title.
- The app icon is derived only by cropping the supplied mark from the exact logo image.
- Existing local data and browser storage continue to use their original keys and formats.
- Historical project records and reference images keep their original names and contents.
