# sidebar-close-behavior Specification

## Purpose

Ensure the mobile navigation sidebar closes reliably on outside backdrop click, X button click, nav link navigation, and sign-out, while keeping the backdrop hidden from assistive technologies and omitted from the DOM when closed.

## Requirements

### Requirement: Close sidebar on outside click (AC1)

The system SHALL close the mobile sidebar when the user clicks or taps anywhere outside the sidebar while it is open.

#### Scenario: Click outside closes the sidebar

- **Given** the mobile sidebar is open
- **When** the user clicks anywhere on the backdrop overlay (outside the `<aside>`)
- **Then** the sidebar slides out of view (`-translate-x-full`) and the backdrop is removed from the DOM

#### Scenario: Click inside the sidebar does not close it

- **Given** the mobile sidebar is open
- **When** the user clicks on an area inside the `<aside>` that has no explicit close handler (e.g., the sidebar title area)
- **Then** the sidebar remains open

### Requirement: Sidebar close behaviors remain intact (AC3)

The system SHALL continue to close the sidebar via the X button, any nav link click, and the sign-out button — these existing behaviors must not regress.

#### Scenario: X button still closes the sidebar

- **Given** the mobile sidebar is open
- **When** the user clicks the X (close) button
- **Then** the sidebar slides closed

#### Scenario: Nav link click still closes the sidebar

- **Given** the mobile sidebar is open
- **When** the user clicks any nav link (Home, Recipes, Categories, Cookbooks, etc.)
- **Then** the sidebar closes and navigation occurs

### Requirement: Accessibility (AC4)

The backdrop overlay element SHALL be hidden from assistive technologies.

#### Scenario: Screen reader ignores backdrop

- **Given** the sidebar is open and the backdrop is rendered
- **When** an axe-core scan runs on the page
- **Then** no new accessibility violations are reported (backdrop has `aria-hidden="true"`)

### Requirement: Performance

The sidebar open/close transition SHALL not cause layout shift or extra repaints on pages where the sidebar is closed.

#### Scenario: Backdrop not in DOM when sidebar is closed

- **Given** the sidebar is closed
- **When** the page is rendered
- **Then** no backdrop div exists in the DOM (conditional render via `{isOpen && ...}`)
