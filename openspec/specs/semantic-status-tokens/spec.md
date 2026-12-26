# semantic-status-tokens Specification

## Purpose

Define semantic status CSS custom properties (`--theme-error-*`, `--theme-success-*`, `--theme-warning-*`) in `src/styles/base.css` using `color-mix()` derivation so status colors respond automatically to theme switching and future themes inherit sensible defaults.

## Requirements

### Requirement: Semantic status tokens defined in base CSS

The system SHALL define `--theme-error-base`, `--theme-error`, `--theme-error-bg`, `--theme-error-border`, `--theme-success-base`, `--theme-success`, `--theme-success-bg`, `--theme-warning-base`, `--theme-warning`, `--theme-warning-bg`, and `--theme-warning-border` as CSS custom properties on `:root` in `src/styles/base.css`.

#### Scenario: Status tokens resolve in all themes

- **Given** any of the four themes (`dark`, `dark-greens`, `light-cool`, `light-warm`) is active on `<html>`
- **When** a component uses `text-[var(--theme-error)]` or `bg-[color:var(--theme-error-bg)]`
- **Then** the resolved color is non-empty, visible against the theme's surface color, and differs from `transparent`

#### Scenario: Dark theme overrides base status hues

- **Given** `html.dark` or `[data-theme="dark"]` is active
- **When** `--theme-error-base` is inspected via `getComputedStyle`
- **Then** it resolves to a brighter value than the `:root` default (e.g. `red-400` vs `red-600`) appropriate for dark surfaces

### Requirement: `color-mix()` derivation for status bg and border tokens

The system SHALL derive `--theme-error-bg`, `--theme-error-border`, `--theme-warning-bg`, `--theme-warning-border`, and `--theme-success-bg` using `color-mix(in srgb, var(--theme-X-base) N%, transparent)` so that overriding `-base` automatically updates all derived tokens.

#### Scenario: Derived tokens update when base is overridden

- **Given** the dark theme overrides `--theme-error-base` to `red-400`
- **When** `--theme-error-bg` is inspected in dark theme
- **Then** it reflects a tint of `red-400` at ~10% opacity, not the `:root` default tint of `red-600`

#### Scenario: Derived tokens are non-zero opacity on any background

- **Given** any active theme
- **When** `--theme-error-bg` is rendered as a background color
- **Then** the element is visually distinct from the page background (i.e. not fully transparent and not fully opaque)

### Requirement: Status colors respond to theme switching

Previously, status colors (error text, backgrounds, borders) were hardcoded Tailwind classes unaffected by theme changes. The system SHALL now update all status colors when the active theme class changes on `<html>`.

#### Scenario: Error color changes when switching from dark to light-cool

- **Given** a form validation error is displayed while `html.dark` is active
- **When** the theme is switched to `html.light-cool`
- **Then** the error text color and background visually update without page reload, and the error remains legible against the light surface

### Requirement: Reliability

The system SHALL preserve dark-theme status color appearance without visual regressions when semantic status tokens are used.

#### Scenario: No visual regression in dark theme

- **Given** the dark theme is active before and after this change
- **When** a Playwright screenshot is taken of a page showing error, success, and warning states
- **Then** the screenshot matches the pre-change baseline within an acceptable pixel diff threshold

### Requirement: Operability

The system SHALL ensure future themes inherit valid status token defaults from `:root` in `src/styles/base.css` without requiring component changes.

#### Scenario: Future theme inherits status defaults

- **Given** a hypothetical new theme CSS file with no status token overrides
- **When** the theme class is applied to `<html>`
- **Then** status tokens resolve from `:root` defaults in `base.css` and render correctly without any component changes
