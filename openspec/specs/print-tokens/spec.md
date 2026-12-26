# print-tokens Specification

## Purpose

Defines the theme-independent `--theme-print-*` CSS custom property namespace, `@media print` ink-saving overrides, `[data-pdf-export]` accent override, and their usage across `CookbookStandaloneLayout`.

## Requirements

### Requirement: `--theme-print-*` namespace with hardcoded light defaults

The system SHALL define explicit light `--theme-print-*` tokens (`bg`, `surface`, `fg`, `fg-muted`, `fg-subtle`, `border`, `accent`) in `src/styles/base.css` `:root` that do not inherit from structural `--theme-*` tokens so dark-theme values never bleed into print output.

#### Scenario: Print tokens resolve to light values in dark theme

- **Given** `html.dark` is active
- **When** the `--theme-print-*` tokens are inspected via `getComputedStyle`
- **Then** `--theme-print-bg` and `--theme-print-surface` resolve to white, `--theme-print-fg` and `--theme-print-accent` to `gray-900`, `--theme-print-fg-muted` to `gray-600`, `--theme-print-fg-subtle` to `gray-500`, and `--theme-print-border` to `gray-200` (not the dark theme's `--theme-*` values)

#### Scenario: Print tokens are consumed by CookbookStandaloneLayout

- **Given** any active theme
- **When** `CookbookStandaloneLayout` renders
- **Then** all text, border, and background colors are drawn from `--theme-print-*` tokens and the layout appears light regardless of active theme

### Requirement: `@media print` overrides for ink-saving

The system SHALL define a `@media print` block in `src/styles/print.css` that overrides `--theme-print-fg-muted` and `--theme-print-border` to slightly darker values for contrast when printing.

#### Scenario: Print media query adjusts border weight

- **Given** the browser print dialog is invoked
- **When** `--theme-print-border` is inspected inside `@media print`
- **Then** it resolves to a slightly darker value than the screen default (`#d1d5db` vs `gray-200`)

### Requirement: `[data-pdf-export]` override block for PDF export

The system SHALL define a `html[data-pdf-export]` block in `src/styles/base.css` that overrides `--theme-print-accent` with a branded color (`cyan-700`) without affecting structural `--theme-*` UI tokens.

#### Scenario: PDF export accent color differs from default print

- **Given** `data-pdf-export` attribute is set on `<html>`
- **When** `--theme-print-accent` is inspected
- **Then** it resolves to the PDF-specific branded color, not the default gray heading color

#### Scenario: PDF export attribute does not affect UI theme tokens

- **Given** `data-pdf-export` attribute is set on `<html>`
- **When** `--theme-fg` (a structural UI token) is inspected
- **Then** it resolves to the active theme's value, unaffected by the PDF export attribute

### Requirement: CookbookStandaloneLayout uses print tokens throughout

The system SHALL use `--theme-print-*` token utilities for color classes in `src/components/cookbooks/CookbookStandaloneLayout.tsx` so print surfaces stay theme-independent.

#### Scenario: Dark theme does not bleed into cookbook print view

- **Given** `html.dark` is active
- **When** a Playwright screenshot is taken of `CookbookStandaloneLayout`
- **Then** no dark background, dark text, or dark border colors appear — the layout renders entirely in the light print palette

#### Scenario: Printed cookbook is unaffected by theme switching

- **Given** the user switches between themes
- **When** `@media print` stylesheet is applied (or browser print dialog opened)
- **Then** the printed output is identical regardless of which UI theme was active

### Requirement: Print token theme consistency

The system SHALL render `CookbookStandaloneLayout` identically in the light print palette across all active site themes.

#### Scenario: Print view renders correctly regardless of active theme

- **Given** each supported site theme is active in sequence
- **When** `CookbookStandaloneLayout` is rendered and compared
- **Then** the rendered print surface is visually identical (light layout throughout) across all themes

### Requirement: PDF export accent override operability

The system SHALL allow a PDF renderer to switch print accent color by setting `data-pdf-export` on `<html>` without component or additional CSS changes.

#### Scenario: PDF renderer can override accent with one attribute

- **Given** a PDF export workflow applies `data-pdf-export` to `<html>` before rendering
- **When** the PDF is generated
- **Then** elements styled with `--theme-print-accent` render in the branded accent color with no additional CSS or component changes required
