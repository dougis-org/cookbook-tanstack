## Purpose

Defines the documentation required so contributors can understand, operate, roll back and extend the PWA implementation.

## ADDED Requirements

### Requirement: PWA documentation content

The system SHALL provide `docs/pwa.md` covering architecture and decisions (minimal SW, no Workbox yet, no Next.js), file map, icon regeneration via `npm run icons:generate`, manifest-vs-token color mirroring, SW cache version bump, kill switch, header requirements, extension guide and the manual verification checklist.

#### Scenario: Required sections present

- **Given** `docs/pwa.md`
- **When** its headings are listed
- **Then** each topic above has a section and the file map names the manifest, `sw.js`, `offline.html`, icons, registration module and theme-color map paths that exist in the repo

#### Scenario: Kill switch procedure is actionable

- **Given** the kill-switch section
- **When** a contributor follows it
- **Then** it states how to unregister the worker, clear caches and which headers must hold, and has been exercised once in a preview environment

### Requirement: Documentation links

The system SHALL link `docs/pwa.md` from `README.md` and briefly from the `CLAUDE.md` Architecture section.

#### Scenario: Links resolve

- **Given** `README.md`, `CLAUDE.md` and `docs/README.md`
- **When** their relative links to `docs/pwa.md` are followed
- **Then** the file exists and each link points at it

### Requirement: Markdown quality

New and edited markdown SHALL pass the repo markdown lint.

#### Scenario: Markdown lint

- **Given** the new and edited `.md` files
- **When** the repo's markdown lint runs
- **Then** it reports no errors

## Traceability

- Proposal element (docs/pwa.md) -> PWA documentation content; Decision 5
- Proposal element (links) -> Documentation links
- Requirement -> Task(s): content -> task 5; links -> task 6
