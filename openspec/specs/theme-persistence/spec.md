# theme-persistence Specification

## Purpose

Defines client-side theme persistence in `localStorage`, pre-hydration FOUC-free application via the inline `<head>` allowlist script and legacy `'light'` migration shim, and post-hydration server-session theme reconciliation for logged-in users.

## Requirements

### Requirement: Theme selection persists to localStorage

The system SHALL store the user's selected theme in `localStorage['cookbook-theme']` and restore it on every subsequent page load, defaulting to `dark` when no preference is stored.

#### Scenario: User selects a theme and reloads

- **Given** the user has the app open with the dark theme active
- **When** the user selects `Light (cool)` from the theme selector, commits it, and reloads the page
- **Then** the page loads with `html.light-cool` active and the theme selector shows `Light (cool)` as the active option

#### Scenario: No stored preference — default to dark

- **Given** the user has no `cookbook-theme` key in localStorage (first visit or cleared storage)
- **When** the user loads the app
- **Then** `<html>` has class `dark` and the theme selector shows `Dark (blues)` as the active option

#### Scenario: localStorage is unavailable

- **Given** localStorage throws (e.g., private browsing restrictions, sandboxed iframe)
- **When** the page loads
- **Then** the app renders in `dark` theme without throwing a JavaScript error

### Requirement: No theme flash on SSR page load

The system SHALL apply the correct theme class to `<html>` before the browser first paints, regardless of the active theme stored in localStorage.

#### Scenario: Stored theme applied before first paint

- **Given** `localStorage['cookbook-theme']` is `'light-cool'`
- **When** the browser navigates to the app
- **Then** `<html class="light-cool">` is set before any content is rendered (no visible dark frame)

#### Scenario: Theme script executes before React hydration

- **Given** the inline theme script is in `<head>` before `<HeadContent />`
- **When** the browser parses the HTML
- **Then** `document.documentElement.className` is set to the stored theme before any React component mounts

### Requirement: `<html>` class is no longer statically hardcoded

The system SHALL set `<html class="dark">` as the server-rendered default, which is immediately overridden by the inline head script on the client before paint.

#### Scenario: SSR renders dark, client corrects to stored preference

- **Given** the server renders `<html class="dark">`
- **When** the inline script runs on the client with `localStorage['cookbook-theme'] === 'light-cool'`
- **Then** `<html class="light-cool">` is in effect before React hydrates

### Requirement: Theme id for light theme changed to `light-cool`

The system SHALL recognise `'light-cool'` as a valid theme id, apply `html.light-cool` class, and display the label `"Light (cool)"` in the theme selector. The old id `'light'` SHALL NOT be listed as a selectable theme.

#### Scenario: Theme selector shows "Light (cool)" option

- **Given** `html.light-cool` support is registered in `ThemeContext.THEMES`
- **When** a user opens the theme selector
- **Then** an option labelled "Light (cool)" is visible in the theme selector
- **And** no option labelled "Light" (without qualifier) appears

#### Scenario: Selecting Light (cool) applies the correct class

- **Given** the theme selector is open with Dark currently active
- **When** the user selects "Light (cool)" and confirms
- **Then** `document.documentElement.className` becomes `'light-cool'`
- **And** `localStorage['cookbook-theme']` becomes `'light-cool'`

#### Scenario: Light (cool) theme persists across page reload

- **Given** `localStorage['cookbook-theme']` is `'light-cool'`
- **When** the page is reloaded
- **Then** `html.light-cool` is applied before hydration (no dark flash)
- **And** the theme selector shows "Light (cool)" as the active option

### Requirement: Inline script allowlist updated to include `light-cool`

The system SHALL apply `'light-cool'` from localStorage before first paint. An unknown stored value SHALL still fall back to `'dark'`.

#### Scenario: `light-cool` stored in localStorage is applied before hydration

- **Given** `localStorage['cookbook-theme']` is `'light-cool'`
- **When** the page loads at `waitUntil: 'commit'` (before React hydration)
- **Then** `document.documentElement.className` is `'light-cool'`

#### Scenario: Unknown theme id falls back to dark

- **Given** `localStorage['cookbook-theme']` is `'solarized'` (not yet registered)
- **When** the page loads
- **Then** `document.documentElement.className` is `'dark'`

### Requirement: localStorage migration shim upgrades `'light'` to `'light-cool'`

The system SHALL transparently upgrade a stored `'light'` value to `'light-cool'` on next page load, so existing users are not downgraded to dark.

#### Scenario: Stored `'light'` is migrated to `'light-cool'` on load

- **Given** `localStorage['cookbook-theme']` is `'light'`
- **When** the inline script runs on page load
- **Then** `localStorage['cookbook-theme']` is rewritten to `'light-cool'`
- **And** `document.documentElement.className` is set to `'light-cool'`
- **And** no dark flash occurs

### Requirement: dark-greens theme persists across page reloads

The system SHALL restore `Dark (greens)` theme on reload when it was the last selected theme.

#### Scenario: dark-greens persists after reload

- **Given** the user has selected `Dark (greens)` and `localStorage` contains `'dark-greens'`
- **When** the user reloads the page
- **Then** `<html>` has class `dark-greens` before any React hydration completes
- **And** the theme picker shows `Dark (greens)` as the active selection after hydration

#### Scenario: dark-greens restored from localStorage on cold load

- **Given** `localStorage` contains `'dark-greens'` and no React state exists yet
- **When** the inline init script runs in `<head>`
- **Then** `document.documentElement.className` is set to `'dark-greens'`

### Requirement: Theme allowlist in init script includes dark-greens

The system SHALL recognise `dark-greens` as a valid theme ID in the FOUC-prevention init script.

#### Scenario: dark-greens ID passes allowlist check

- **Given** `localStorage` contains `'dark-greens'`
- **When** the inline `themeInitScript` in `__root.tsx` runs
- **Then** `document.documentElement.className` is set to `'dark-greens'` (not the fallback `'dark'`)

#### Scenario: Unknown ID still falls back to dark

- **Given** `localStorage` contains `'unknown-theme'`
- **When** the inline `themeInitScript` runs
- **Then** `document.documentElement.className` is set to `'dark'`

### Requirement: Logged-in users' theme is reconciled against a server-persisted value after hydration

The system SHALL, for a logged-in user whose session carries a `user.theme` value that differs from the `localStorage`-resolved theme, update the active theme (DOM class, React state, and `localStorage`) to match the session value after hydration completes. `localStorage` SHALL remain authoritative for the pre-hydration, flash-avoidance first paint — this reconciliation happens only after mount.

#### Scenario: Session theme differs from localStorage on a new device

- **Given** a logged-in user whose session has `user.theme` = `'dark-greens'`
- **And** this device's `localStorage['cookbook-theme']` is unset (defaults to `'dark'`)
- **When** the page loads and hydration completes
- **Then** the page first paints `'dark'` (no regression to today's flash-free single-device pre-hydration behavior)
- **And** shortly after hydration, `document.documentElement.className` updates to `'dark-greens'`
- **And** `localStorage['cookbook-theme']` is updated to `'dark-greens'`

#### Scenario: Session theme matches localStorage — no visible change

- **Given** a logged-in user whose session has `user.theme` = `'light-cool'`
- **And** this device's `localStorage['cookbook-theme']` is already `'light-cool'`
- **When** the page loads and hydration completes
- **Then** no theme change or flash occurs; the page remains on `'light-cool'` throughout

#### Scenario: Anonymous/logged-out users are unaffected

- **Given** no active session
- **When** the page loads
- **Then** theme resolution behaves using `localStorage` only, with no server reconciliation attempted

### Requirement: Performance — no flash of wrong theme with light-cool stored

The inline theme init script SHALL apply `light-cool` to `document.documentElement` before first paint whenever `'light-cool'` is stored in `localStorage`.

#### Scenario: No dark flash when light-cool is the stored preference

- **Given** `localStorage['cookbook-theme']` is `'light-cool'`
- **When** the page is navigated to and captured at `waitUntil: 'commit'`
- **Then** `document.documentElement.className` is `'light-cool'` — the dark theme is never painted

### Requirement: Reliability — migration shim is idempotent

The `localStorage` migration shim SHALL rewrite only `'light'` and SHALL NOT perform redundant writes when `'light-cool'` is already stored.

#### Scenario: Shim does not rewrite `light-cool` to itself repeatedly

- **Given** `localStorage['cookbook-theme']` is already `'light-cool'`
- **When** the inline script runs
- **Then** `localStorage['cookbook-theme']` remains `'light-cool'` and no unnecessary write occurs

### Requirement: Reliability — localStorage unavailable does not crash the shim

The inline theme init script and `ThemeProvider` SHALL catch `localStorage` access errors and fall back to `'dark'` without throwing an uncaught exception.

#### Scenario: Inline script handles localStorage access error gracefully

- **Given** localStorage throws on read (e.g., private browsing, sandboxed iframe)
- **When** the inline script runs
- **Then** the error is caught; `html` class remains `'dark'`; no JavaScript error propagates

### Requirement: Performance — reconciliation does not block first paint

Post-hydration session theme reconciliation SHALL NOT block first paint.

#### Scenario: Reconciliation does not block first paint

- **Given** a logged-in user with a session-stored theme
- **When** the page loads
- **Then** first paint occurs using the pre-hydration inline-script/localStorage value, unblocked by any network or session-resolution wait
