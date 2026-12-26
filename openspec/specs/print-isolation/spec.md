# print-isolation Specification

## Purpose

Ensures cookbook print and TOC routes render in a fixed light palette via subtree-scoped CSS variable overrides in `PrintLayout`, without mutating `document.documentElement` or affecting the active site theme.

## Requirements

### Requirement: `PrintLayout` uses CSS variable scoped overrides (not DOM manipulation)

The system SHALL render print surfaces using a `<div>` that locally overrides `--theme-*` CSS variables to fixed light values, without manipulating `<html>` class or any global state.

#### Scenario: Print layout renders with light colours regardless of active theme

- **Given** the user has the dark theme active
- **When** a cookbook print page is rendered inside `PrintLayout`
- **Then** the print surface shows a white background and dark text, and the rest of the app remains in dark theme

#### Scenario: Multiple nested `PrintLayout` instances do not conflict

- **Given** two `PrintLayout` components are rendered simultaneously (e.g., a test that mounts two instances)
- **When** both components mount and unmount in any order
- **Then** no global state is modified and no errors are thrown

### Requirement: `PrintLayout` no longer manipulates `<html>` class

The system SHALL NOT add or remove classes from `document.documentElement` during print rendering.

#### Scenario: Active theme class on `<html>` is unchanged by PrintLayout

- **Given** the user is on the dark theme (`<html class="dark">`)
- **When** a route containing `PrintLayout` is rendered
- **Then** `<html>` continues to have class `dark` throughout the lifecycle of that route

#### Scenario: No cleanup effect on `PrintLayout` unmount

- **Given** a `PrintLayout` is mounted and then unmounted
- **When** the component unmounts
- **Then** no `useLayoutEffect` cleanup runs, no class is toggled, and no dataset attributes are set on `document.documentElement`

### Requirement: Cookbook print routes wrapped in PrintLayout

The system SHALL wrap the content of `cookbooks.$cookbookId_.toc.tsx` and `cookbooks.$cookbookId_.print.tsx` in `<PrintLayout>`.

#### Scenario: TOC route uses PrintLayout

- **Given** the TOC route component renders
- **When** the component tree is inspected
- **Then** `CookbookStandalonePage` and all its descendants are children of `PrintLayout`

#### Scenario: Print route uses PrintLayout

- **Given** the print route component renders
- **When** the component tree is inspected
- **Then** `CookbookStandalonePage`, `CookbookTocList`, `RecipeDetail` sections, and `CookbookAlphaIndex` are all descendants of `PrintLayout`

### Requirement: Print output is unaffected by Light (warm) theme

The system SHALL override warm background tokens to white within the `PrintLayout` wrapper, ensuring print output is identical regardless of the active theme.

#### Scenario: PrintLayout renders white background under Light (warm)

- **Given** the user has Light (warm) set as their active theme
- **When** the user navigates to a cookbook print route (e.g. `/cookbooks/:id/print`)
- **Then** the `PrintLayout` wrapper's inline `--theme-bg` style value is `white`
- **And** the visible print area background is white, not amber

### Requirement: Print isolation reliability across themes

The system SHALL produce consistent white-background, near-black-text print output regardless of which site theme is active.

#### Scenario: Print output consistent across all themes

- **Given** any active theme (dark, light, warm, or any future theme)
- **When** a cookbook is printed or the print preview is opened
- **Then** the printed output shows white background (`white`) and near-black text (`#111827`) regardless of the active theme

### Requirement: PrintLayout subtree isolation

The system SHALL confine `PrintLayout` styling overrides to its own DOM subtree with no side effects on surrounding components.

#### Scenario: PrintLayout has no side effects on surrounding components

- **Given** `PrintLayout` is used inside any route
- **When** the component mounts or unmounts
- **Then** no observable changes occur outside the component's own DOM subtree
