## Purpose

Defines the self-contained, branded offline page (`public/offline.html`) shown when a navigation fails for lack of network.

## ADDED Requirements

### Requirement: Branded self-contained offline page

`public/offline.html` SHALL render the brand name "My CookBooks", the heading "You're offline", the text "Check your connection and try again.", and a "Try Again" button that calls `location.reload()`, using only inline CSS/JS, no external resources, and no emoji.

#### Scenario: Page content and self-containment

- **Given** the contents of `public/offline.html`
- **When** it is inspected
- **Then** it contains the strings above, has no `http(s)://` resource references, and no `<link rel="stylesheet">`/external `<script src>`

#### Scenario: Try Again recovers

- **Given** the browser shows the offline page and connectivity returns
- **When** the user clicks "Try Again"
- **Then** the page reloads and the app loads

### Requirement: Theme-aware colors

The page SHALL default to the dark theme and SHALL apply the theme stored in `localStorage['cookbook-theme']` when valid, falling back to dark (matching the app's class-based themes, not `prefers-color-scheme`) when none is stored, with storage access guarded against exceptions.

#### Scenario: Stored theme applied

- **Given** `localStorage['cookbook-theme']` is `light-warm`
- **When** the offline page loads
- **Then** the light-warm palette is applied

#### Scenario: Storage unavailable

- **Given** localStorage throws
- **When** the page loads
- **Then** it renders with the default dark palette without errors

## Traceability

- Proposal (offline page) -> requirements above; [Design](../../changes/archive/2026-12-11-pwa-sw/design.md) Decision 4
- Requirement -> Task(s): [tasks.md](../../changes/archive/2026-12-11-pwa-sw/tasks.md) task 5

## Non-Functional Acceptance Criteria

### Requirement: Performance

#### Scenario: Latency budget

- **Given** the page is precached
- **When** it is served offline
- **Then** it requires zero network requests to render
