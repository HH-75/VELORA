# ADR 0009: Notes folders and formatted content

**Status:** Accepted
**Date:** 2026-12-28

## Context

The owner approved expanding the Notes page beyond its prior plain-text CRUD scope to match the supplied Notes reference. The page needs folders, pinning, search, list/grid browsing, formatted content, and checklists while preserving existing note records and the centralized localStorage architecture.

## Decision

Keep the existing `notes` collection and `body` string. Store supported formatting and checklist state as Markdown text and render it using safe DOM construction; do not inject note bodies as HTML. Add an optional `noteFolders` collection and optional `folderId` and `isPinned` note fields to the existing validated state. Existing schema-v2 records without the new fields remain valid and are not rewritten during load. Folder deletion removes only the folder and clears its references, preserving the notes.

## Consequences

- Notes remain editable and exportable as text, and formatting is independent of browser HTML parsing.
- Validation rejects malformed folder collections and dangling folder references before save/import.
- The Notes UI uses the existing page-state and save callback; it does not own storage.
- Rich text attachments, collaboration, and synchronization remain out of scope.

## Alternatives considered

- **Store HTML in note bodies:** Rejected because it complicates validation and safe rendering of user content.
- **Introduce a new storage schema version:** Rejected because the added collections/fields are optional and can remain backward compatible with existing v2 data.
