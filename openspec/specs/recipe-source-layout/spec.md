# recipe-source-layout Specification

## Purpose

Defines where and how the recipe detail page shows a recipe's source, including the personal source name, relative to the title, tags and actions on screen and in print.

## Requirements

### Requirement: Source precedes chiclet wrapper in DOM

The system SHALL render the source attribution element before the chiclet wrapper in the DOM when a recipe has a source.

#### Scenario: Recipe with source and taxonomy tags

- **Given** a recipe has `sourceName` set and at least one taxonomy classification
- **When** `RecipeDetail` renders
- **Then** the source element appears before the chiclet wrapper (`data-testid="chiclet-wrapper"`) in the DOM

#### Scenario: Recipe with source but no taxonomy tags

- **Given** a recipe has `sourceName` set but no taxonomy classifications
- **When** `RecipeDetail` renders
- **Then** the source element is present and no chiclet wrapper is rendered; source appears directly below the title

### Requirement: Inner wrapper has print flex-row classes

The system SHALL wrap the recipe title `<h1>` and source attribution in a shared div that switches to `flex-row` on print.

#### Scenario: Inner wrapper class list

- **Given** any recipe rendered with `RecipeDetail`
- **When** the component mounts
- **Then** the div wrapping `<h1>` and source contains the classes `print:flex-row`, `print:items-baseline`, and `print:justify-between`

#### Scenario: No source — inner wrapper renders without source child

- **Given** a recipe with no `sourceName`
- **When** `RecipeDetail` renders
- **Then** the inner wrapper contains only the `<h1>` and no source element; the print flex-row layout degrades gracefully (title fills the full width)

### Requirement: Source text size remains text-sm

The system SHALL continue rendering source attribution text at `text-sm` regardless of its new DOM position.

#### Scenario: Source element class list

- **Given** a recipe with `sourceName` set
- **When** `RecipeDetail` renders
- **Then** the source `<p>` element retains the `text-sm` class (verified by class assertion in test)

### Requirement: Actions wrapper is hidden on print

The system SHALL apply `print:hidden` to the actions wrapper div so action buttons do not appear on printed output.

#### Scenario: Actions wrapper print class

- **Given** actions are provided to `RecipeDetail`
- **When** the component renders
- **Then** the div wrapping actions has the class `print:hidden`

#### Scenario: No actions provided

- **Given** no actions are passed to `RecipeDetail`
- **When** the component renders
- **Then** no actions wrapper div is rendered (conditional rendering unchanged)

### Requirement: Source attribution display includes personalSourceName

The system SHALL append the custom personal source name, preceded by a middle-dot separator `·` (U+00B7), to the source attribution line if `personalSourceName` is present and has a non-empty, non-whitespace value.

#### Scenario: Owner viewing recipe with personal source name

- **Given** a recipe has `sourceName` set to `"Personal"` and `personalSourceName` set to a non-empty string (e.g. `"Aunt Mary"`)
- **When** the `RecipeDetail` component renders
- **Then** the source attribution paragraph displays `"Source: Personal · Aunt Mary"`

#### Scenario: Owner viewing recipe with empty or whitespace personal source name

- **Given** a recipe has `sourceName` set to `"Personal"` and `personalSourceName` is undefined, null, or empty/whitespace-only (e.g. `"   "`)
- **When** the `RecipeDetail` component renders
- **Then** the source attribution paragraph displays `"Source: Personal"` and no middle-dot separator is rendered

#### Scenario: Non-owner viewing personal recipe

- **Given** a personal recipe is viewed by a non-owner or unauthenticated user (where `personalSourceName` is absent/stripped by the backend)
- **When** the `RecipeDetail` component renders
- **Then** the source attribution paragraph displays `"Source: Personal"` and no middle-dot separator is rendered

### Requirement: Source print layout uses Tailwind utilities

The system SHALL lay out the title and source for print through `print:` Tailwind utilities in `RecipeDetail`, without custom `@media print` CSS for them.

#### Scenario: Styles are Tailwind-only

- **Given** the title and source row in `RecipeDetail`
- **When** `src/styles.css` and `src/styles/print.css` are inspected
- **Then** neither contains a print rule for the title and source layout

### Requirement: Performance — Rendering overhead

The system SHALL render the source line from recipe data that is already loaded.

#### Scenario: Rendering overhead

- **Given** any recipe detail rendering flow
- **When** the source line is rendered
- **Then** the parsing and trimming of `personalSourceName` introduces no asynchronous work or network requests
