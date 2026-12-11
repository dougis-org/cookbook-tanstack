## Purpose

Keep the browser and OS chrome color (`theme-color` meta tag) in step with the user's active theme so installed PWAs and mobile browsers feel native on every theme.

## ADDED Requirements

This document details *changes* to requirements and is additive to the [`design.md`](../../design.md) document, not a replacement.

### Requirement: Theme color map mirrors theme backgrounds

The system SHALL define one map from every theme id in `THEMES` to a chrome color equal to that theme's `--theme-bg` token (`dark` #0f172a, `dark-greens` #103c48, `light-cool` #f1f5f9, `light-warm` #fffbeb).

#### Scenario: Map covers all themes

- **Given** the `THEMES` list
- **When** the color map is inspected
- **Then** it has an entry for every theme id and no others

#### Scenario: Map matches token CSS

- **Given** `design-system/tokens/colors-and-type.css`
- **When** the drift test parses each theme's `--theme-bg`
- **Then** each equals the map value, and the test fails if any differs

### Requirement: Meta set before first paint

The inline theme-init script SHALL set the `theme-color` meta content synchronously with the `<html>` class, using the same allowlist and legacy migration.

#### Scenario: Stored theme color before first paint

- **Given** `localStorage["cookbook-theme"]` is each valid theme id
- **When** the page loads (the inline head script runs synchronously before first paint; `domcontentloaded` is the earliest point a test can observe it)
- **Then** the `theme-color` meta content equals that theme's color and the class matches

#### Scenario: Legacy light migrates

- **Given** stored theme `light`
- **When** the page loads
- **Then** class is `light-cool` and meta content is `#f1f5f9`

#### Scenario: Unknown theme falls back

- **Given** stored theme is unknown or localStorage throws
- **When** the page loads
- **Then** class is `dark` and meta content is `#0f172a`

#### Scenario: Missing meta tag

- **Given** the document has no `theme-color` meta
- **When** the init script or `applyThemeColor` runs
- **Then** a `theme-color` meta is created in `<head>` with the correct content

### Requirement: Meta follows every runtime theme change

Every code path that sets `document.documentElement.className` to a theme (ThemeContext mount, `setTheme`, session reconciliation, Header preview and revert) SHALL also update the `theme-color` meta.

#### Scenario: Theme switch updates meta

- **Given** the active theme is `dark`
- **When** the user selects `light-warm` in the header drawer
- **Then** the meta content becomes `#fffbeb` immediately

#### Scenario: Reconciliation updates meta

- **Given** a logged-in user whose server theme differs from the stored theme
- **When** session reconciliation applies the server theme
- **Then** the meta content matches the applied theme

#### Scenario: Preview and revert

- **Given** the header theme picker previews a theme
- **When** the preview is cancelled (cancel, Escape, click-outside, unmount)
- **Then** the meta content reverts to the committed theme's color

### Requirement: No hydration mismatch

The SSR `theme-color` meta fallback (`#0f172a`) and the init script SHALL NOT cause hydration warnings.

#### Scenario: Clean hydration

- **Given** a stored non-default theme
- **When** the page loads and hydrates
- **Then** no hydration mismatch warning is logged and the meta matches the active theme

## Traceability

- Color map, drift test -> Theme color map mirrors theme backgrounds -> tasks 1, 2
- Init script -> Meta set before first paint -> task 3
- ThemeContext/Header paths -> Meta follows every runtime theme change -> tasks 4, 5
- Hydration -> No hydration mismatch -> task 6
- Design Decisions 1-5 map to the requirements above in order.

## Non-Functional Acceptance Criteria

### Requirement: Performance

#### Scenario: No flash of wrong chrome color

- See functional scenario: Stored theme color before first paint.

### Requirement: Security

#### Scenario: Serialized map is injection-safe

- **Given** the color map serialized into the inline script
- **When** the script is generated
- **Then** `<` is escaped as `\u003c`, matching the allowlist serialization
