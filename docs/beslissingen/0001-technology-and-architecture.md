# ADR 0001: Technology and Architecture

**Status:** Accepted

## Context

Velora is a student portfolio project with eight application pages and a finalized specification in `docs/specificatie.md`. The project requires HTML, CSS, and JavaScript, local browser storage, no backend, and a maintainable implementation that the student can understand and present. The inspected project currently has no application code or package manifest.

## Decision

Build Velora with HTML, CSS, and vanilla JavaScript. Keep the application architecture small, avoid unnecessary external dependencies, and separate business logic from UI rendering and event handling so core rules can be tested independently.

## Alternatives considered

- **A JavaScript UI framework:** It can provide component and routing conventions, but introduces framework knowledge, dependencies, and setup that are not required by the specification.
- **A backend-driven application:** It could support remote services and shared accounts, but those are explicitly outside Velora's scope.
- **A large or highly abstract front-end architecture:** It may support larger products, but would add structure and maintenance burden beyond this student project's needs.

## Consequences

- The application remains aligned with the required HTML, CSS, and vanilla JavaScript stack and is easier to explain as a portfolio project.
- No build tooling or framework dependency is required by this decision.
- The project must organize shared UI and business rules carefully as the eight pages grow; plain JavaScript does not enforce that separation automatically.
- At least three business rules still need to be independently testable and tested, as required by the specification.
