# ADR 0003: Language and Project Conventions

**Status:** Accepted

## Context

The eight reference screenshots and finalized specification define a Dutch-language Velora interface. The specification also requires English technical documentation, source code, identifiers, filenames, and comments. The project has no language preference or second UI language.

## Decision

Keep interface labels, instructions, validation messages, and system-generated user-facing text in Dutch. User-entered content, such as group names and category names, may be in any language. Write technical documentation in English and use English for code, identifiers, filenames, and comments. Do not add a language selector or translated UI.

## Alternatives considered

- **Use Dutch for both the UI and technical materials:** This would align the technical materials with the interface language but conflict with the approved English documentation and code convention.
- **Use English for both the UI and technical materials:** This would simplify language consistency in the implementation but conflict with the Dutch reference screenshots and approved UI requirement.
- **Support multiple UI languages:** This would expand the interface scope and require translation behavior not approved in the specification.

## Consequences

- Users see Dutch interface labels, instructions, validation messages, and system-generated text consistent with the supplied visual references. User-entered content may use any language.
- Technical materials and implementation names remain consistent in English.
- Validation and other system-generated user-facing messages must be Dutch.
- No language preference or localization system is needed for the Dutch-only UI.
