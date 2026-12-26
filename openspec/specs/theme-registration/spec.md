# theme-registration Specification

## Purpose

Defines registration and selectability of the `Light (warm)` (`light-warm`) theme in `ThemeContext.THEMES` and its persistence across page reloads.

## Requirements

### Requirement: Light (warm) theme is selectable from the theme menu

The system SHALL present a "Light (warm)" option in the theme selector and apply the `light-warm` class to `<html>` when selected.

#### Scenario: Light (warm) option appears in theme selector

- **Given** the user is on any page with the default or any stored theme
- **When** the user opens the theme selector
- **Then** an option labelled "Light (warm)" is visible in the theme selector

#### Scenario: Selecting Light (warm) applies warm theme class

- **Given** the app is running in any theme
- **When** the user selects "Light (warm)" in the theme selector
- **Then** `document.documentElement.className` is `light-warm`
- **And** key surface background colors differ from both the dark and light-cool themes

#### Scenario: Light (warm) preference persists across page reload

- **Given** `localStorage` contains `cookbook-theme = light-warm`
- **When** the user navigates to any page (fresh load or reload)
- **Then** `document.documentElement.className` contains `light-warm` before and after hydration
- **And** the "Light (warm)" option in the theme selector is marked as active

#### Scenario: No flash — html has light-warm class before hydration when light-warm stored

- **Given** `localStorage` contains `cookbook-theme = light-warm`
- **When** the page is loaded with `waitUntil: 'commit'` (before React hydration)
- **Then** `document.documentElement.className` already contains `light-warm`
