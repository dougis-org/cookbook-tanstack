# theme-palette Specification

## Purpose

Defines the CSS custom property palette, WCAG AA contrast requirements, and zero-JS token resolution for the `light-warm` theme in `src/styles/themes/light-warm.css`.

## Requirements

### Requirement: Light (warm) palette applies correct token values

The system SHALL resolve all 15 CSS custom properties to warm-toned values under `html.light-warm` as defined in `src/styles/themes/light-warm.css`.

#### Scenario: Background token resolves to amber.50

- **Given** the Light (warm) theme is active (`html.light-warm`)
- **When** `getComputedStyle(document.documentElement).getPropertyValue('--theme-bg')` is evaluated
- **Then** the resolved value equals the computed color for `amber.50` (`#fffbeb` / `rgb(255 251 235)`)

#### Scenario: Accent token resolves to amber.700

- **Given** the Light (warm) theme is active
- **When** an active filter chip is rendered (e.g. `?hasImage=true`)
- **Then** the chip's computed text color equals the resolved value of `--theme-accent`
- **And** `--theme-accent` resolves to `amber.700` (`#b45309` / approximately `rgb(180 83 9)`)

#### Scenario: Header surface changes color on switch to Light (warm)

- **Given** the app is in Dark theme
- **When** the user switches to Light (warm)
- **Then** the `.site-header` background color is different from the dark theme value

### Requirement: Warm accent meets WCAG AA contrast on white surface

The system SHALL use an accent color that achieves at least a 4.5:1 contrast ratio against white for the Light (warm) theme.

#### Scenario: amber.700 contrast on white is at least 4.5:1

- **Given** `--theme-accent` resolves to `amber.700` (`#b45309`)
- **When** rendered as foreground text on a white (`#ffffff`) surface
- **Then** the contrast ratio is approximately 4.7:1, meeting WCAG AA

### Requirement: Accessibility — Light (warm) text contrast

The Light (warm) palette SHALL maintain WCAG AA or better contrast for primary, muted, and accent foreground tokens against white surfaces.

#### Scenario: Foreground/background contrast for primary text

- **Given** the Light (warm) theme is active
- **When** body text (`--theme-fg` = `stone.900` on white surface) is rendered
- **Then** the contrast ratio is approximately 16:1, exceeding WCAG AAA

### Requirement: Performance — zero-JS token resolution

The Light (warm) theme tokens SHALL resolve natively via CSS custom properties with no JavaScript runtime cost during theme switching.

#### Scenario: No additional runtime cost

- **Given** the Light (warm) CSS file is loaded
- **When** the theme is applied or switched
- **Then** no JavaScript executes for token resolution — CSS custom properties resolve natively by the browser
