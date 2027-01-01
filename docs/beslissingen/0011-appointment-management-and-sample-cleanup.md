# ADR 0011: Appointment Management and Retired Sample Cleanup

**Status:** Accepted
**Date:** 2027-01-01

## Context

Appointments are shared calendar records used by Dashboard and Tasks & Planning. The appointment domain already validates and supports create, update, and delete operations, but the interface exposed appointments as read-only timeline entries. This prevented users from removing an unwanted appointment through the application.

The first-launch sample data also included the fixed record `sample-appointment` (“Studieblok”), which could remain in already-initialized storage. The owner requested its removal without changing real appointments or other stored collections.

## Decision

Expose appointment creation, editing, and confirmed deletion in Tasks & Planning, using the existing appointment domain and shared state save callback. Keep the records visible to Dashboard and planning views; do not add a separate Calendar page or storage collection.

Do not seed `sample-appointment` for new users. When loading or importing existing state, remove only an appointment whose ID is exactly `sample-appointment` and whose `isSample` flag is `true`. Persist this cleanup when it is found in local storage. If the write fails, report the error and leave the stored value unchanged. Preserve real appointments, all other sample records, other collections, schema versions, and both existing storage keys.

## Consequences

- Users can manage real appointments from Tasks & Planning, and edits are reflected by shared Dashboard and calendar-event derivation.
- Existing state is cleaned without a broad reset or schema migration; an older backup import cannot restore this one retired sample record.
- Other sample records continue to follow the first-launch-only lifecycle.

## Alternatives considered

- **Leave appointments read-only:** Rejected because users could not manage an appointment from the interface.
- **Remove all sample records or reset stored state:** Rejected because the request identifies only one unwanted sample appointment and requires preservation of all other data.
- **Delete appointments based only on title or date:** Rejected because those fields are not unique; the exact ID and sample flag identify the retired record.
