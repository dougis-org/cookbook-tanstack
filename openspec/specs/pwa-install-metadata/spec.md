## Purpose

Defines the root document head metadata and standalone-mode layout behavior that let browsers and iOS Safari recognize My CookBooks as an installable app.

## ADDED Requirements

This document details *changes* to requirements and is additive to the [`design.md`](../../changes/archive/2026-12-11-pwa-head/design.md) document, not a replacement.

### Requirement: Manifest and icon links in the head

The system SHALL emit, exactly once in the server-rendered `<head>`, a `link rel="manifest"` to `/manifest.webmanifest`, a `link rel="apple-touch-icon"` to `/icons/apple-touch-icon.png`, and `link rel="icon"` entries for `/favicon.svg` and `/favicon-32.png`.

#### Scenario: Links present once

- **Given** any page request
- **When** the SSR HTML is inspected
- **Then** each of those four links appears exactly once with the stated href

### Requirement: Platform meta tags

The system SHALL emit exactly once each: `theme-color` `#0f172a`, `mobile-web-app-capable` `yes`, `apple-mobile-web-app-capable` `yes`, `apple-mobile-web-app-title` `My CookBooks`, and `apple-mobile-web-app-status-bar-style` `default`.

#### Scenario: Meta present once

- **Given** any page request
- **When** the SSR HTML is inspected
- **Then** each meta name appears exactly once with the stated content

#### Scenario: Status bar style is default

- **Given** the light-warm theme in standalone mode on iOS
- **When** the status bar renders
- **Then** it does not overlay content (style is not `black-translucent`)

### Requirement: Viewport with safe-area opt-in

The system SHALL emit a single viewport meta of `width=device-width, initial-scale=1, viewport-fit=cover`.

#### Scenario: Single viewport tag

- **Given** any page request
- **When** the SSR HTML is inspected
- **Then** exactly one viewport meta exists and includes `viewport-fit=cover`

### Requirement: Safe-area insets respected

The header, mobile drawer and footer SHALL pad for `env(safe-area-inset-*)` so no content sits under a notch or home indicator.

#### Scenario: Notched device standalone

- **Given** the installed app on a notched device in each of the four themes
- **When** viewing header, open drawer and footer
- **Then** no interactive content is hidden under the notch or home indicator

#### Scenario: Non-notched browser unchanged

- **Given** a desktop browser (insets are 0)
- **When** the header renders
- **Then** its padding equals the pre-change padding

### Requirement: Standalone navigation always offers a way back

The system SHALL provide an on-screen route to the home page and primary navigation on every page without relying on browser back controls.

#### Scenario: Deep page in standalone

- **Given** standalone display mode on a recipe detail page
- **When** the user looks for navigation
- **Then** the header brand link to `/` and the menu drawer are available

### Requirement: Print output unchanged

The system SHALL keep chrome hidden when printing and `print.css` behavior unchanged.

#### Scenario: Print recipe

- **Given** a recipe print view
- **When** printing
- **Then** header, footer and drawer are not rendered in print output, as before

### Requirement: Existing boot behavior preserved

The system SHALL keep FOUC prevention and the `data-hydrated` marker working.

#### Scenario: Existing e2e suites

- **Given** the change is applied
- **When** `fouc-prevention` and `hydration-marker` specs run
- **Then** they pass unchanged

## Traceability

- Head links/meta -> Requirements 1-2 -> tasks 1-2
- Viewport/safe-area (Decision 3) -> Requirements 3-4 -> tasks 3-4
- Navigation audit (Decision 5) -> Requirement 5 -> task 5
- Print / boot preserved -> Requirements 6-7 -> task 6

## Non-Functional Acceptance Criteria

### Requirement: Reliability

#### Scenario: Dedupe stability

- **Given** navigation between routes
- **When** the head updates client-side
- **Then** no duplicate `theme-color`, viewport or icon tags accumulate (see functional scenarios for the SSR case)
