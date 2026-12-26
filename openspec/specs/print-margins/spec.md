# print-margins Specification

## Purpose

Defines named `@page cookbook-page` print margins for cookbook print and TOC sections, and temporary `document.title` swapping during cookbook print dialog invocation.

## Requirements

### Requirement: Named `@page` rule for cookbook print sections

The system SHALL apply reduced top/bottom (0.5 cm) and defined left/right (1 cm) margins to every cookbook recipe section and TOC page when printing, using a named `@page cookbook-page` rule.

#### Scenario: Recipe section page margins are tightened on print

- **Given** a user opens a cookbook print URL (e.g., `/cookbooks/:id/print`)
- **When** the browser renders the print layout
- **Then** every `.cookbook-recipe-section` element uses the `cookbook-page` named page, resulting in 0.5 cm top/bottom and 1 cm left/right margins on each recipe page

#### Scenario: TOC page margins are tightened on print

- **Given** a user opens a cookbook print URL
- **When** the browser renders the print layout
- **Then** the `.cookbook-toc-page` element uses the `cookbook-page` named page, resulting in the same reduced margins as recipe sections

#### Scenario: Single-recipe print is unaffected

- **Given** a user opens a single-recipe print URL (e.g., `/recipes/:id`) and prints
- **When** the browser applies print styles
- **Then** the recipe page continues to use the global `@page { margin: 1 cm }` rule — no `cookbook-page` margins apply

#### Scenario: Safari graceful fallback

- **Given** a user is on Safari, which does not support the `page` CSS property
- **When** the browser renders the cookbook print layout
- **Then** the browser silently ignores `page: cookbook-page` and falls back to the global `@page { margin: 1 cm }` rule — no layout breakage occurs

### Requirement: `cookbook-toc-page` class on TOC section wrapper

The system SHALL apply a `cookbook-toc-page` CSS class to the TOC section wrapper in the cookbook print route component.

#### Scenario: TOC wrapper receives class from the route component

- **Given** a cookbook with recipes is displayed in the standalone/print layout
- **When** the route component renders
- **Then** the TOC section wrapper element has the CSS class `cookbook-toc-page`

### Requirement: Browser tab title during cookbook print

The system SHALL temporarily set `document.title` to the cookbook name before triggering `window.print()`, and SHALL restore the original title after the print dialog closes (or on component unmount).

#### Scenario: Browser header shows cookbook name during print

- **Given** a user opens `/cookbooks/:id/print` with `displayonly` not set
- **When** `window.print()` is called
- **Then** the browser print dialog shows the cookbook name (e.g., "My Favourite Recipes") in the header/footer where the page title normally appears

#### Scenario: Original document title is restored after print

- **Given** the print dialog has been opened and then dismissed or confirmed
- **When** `window.print()` returns (the call is synchronous/blocking)
- **Then** `document.title` is reset to the value it had before the print dialog opened

#### Scenario: Title is not changed in display-only mode

- **Given** the print URL is opened with `?displayonly=1`
- **When** the component mounts
- **Then** `document.title` is NOT changed (title swap is gated behind `!displayOnly`)

### Requirement: Print margin CSS performance

The system SHALL apply cookbook print margins purely through static `@media print` CSS with no measurable rendering overhead.

#### Scenario: No rendering overhead from CSS change

- **Given** a cookbook print page with 20+ recipes
- **When** the browser renders the print layout
- **Then** the named `@page` rule adds no measurable rendering delay because it is static print CSS

### Requirement: Title restoration on print error or unmount

The system SHALL restore `document.title` to its original value even if `window.print()` throws or the component unmounts.

#### Scenario: Title is always restored even if print errors

- **Given** the `window.print()` call throws or the component unmounts before `window.print()` is called
- **When** the `useEffect` cleanup function runs
- **Then** `document.title` is restored to its original value regardless of whether `window.print()` completed successfully
