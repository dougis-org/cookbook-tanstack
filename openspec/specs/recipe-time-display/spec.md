# recipe-time-display Specification

## Purpose

Defines how the recipe form marks prep and cook time as not applicable, and how a missing or zero time is shown as "N/A" on recipe and cookbook pages.

## Requirements

### Requirement: N/A toggle for prep time and cook time in RecipeForm

The system SHALL provide independent "N/A" toggle controls for the Prep Time and Cook Time fields in `RecipeForm`. When a toggle is active, the corresponding number input SHALL be disabled and the field's value SHALL be submitted as `null`. When inactive, the field behaves as a normal number input.

#### Scenario: User marks Prep Time as N/A

- **Given** the user is editing a recipe with `prepTime: 30`
- **When** the user activates the "N/A" toggle for Prep Time
- **Then** the Prep Time number input becomes disabled
- **And** submitting the form sends `prepTime: null` to the `recipes.update` mutation

#### Scenario: User clears an N/A toggle to re-enter a value

- **Given** the user has the "N/A" toggle active for Cook Time (input disabled, no value)
- **When** the user deactivates the "N/A" toggle
- **Then** the Cook Time number input becomes enabled and empty
- **And** the user can type a new numeric value which is submitted normally

#### Scenario: Form loads with a legacy zero value

- **Given** a recipe has `cookTime: 0` in the database
- **When** the user opens the recipe in `RecipeForm` for editing
- **Then** the Cook Time "N/A" toggle is active by default
- **And** the Cook Time number input is disabled

#### Scenario: Autosave persists an N/A toggle the same way manual submit does

- **Given** the user is editing an existing recipe and activates the "N/A" toggle for Prep Time
- **When** the autosave debounce interval elapses
- **Then** the autosave mutation payload includes `prepTime: null`

### Requirement: Consistent "N/A" display for missing or zero prep/cook time

The system SHALL display the literal text "N/A" for `prepTime` or `cookTime` wherever it is rendered to a user, whenever the underlying value is `null`, `undefined`, or `0`. This applies uniformly across `RecipeDetail`, `RecipeCard`, `CookbookRecipeCard`, and `CookbookStandaloneLayout` (including any print rendering that reuses these components). The compact print meta line and print footer row are the exception: they omit missing times, as defined in `recipe-print-meta`.

#### Scenario: Recipe detail page shows N/A for a null prep time

- **Given** a recipe has `prepTime: null`
- **When** the user views the recipe detail page
- **Then** the Prep Time field displays "N/A"

#### Scenario: Recipe card shows N/A instead of omitting the label

- **Given** a recipe has `cookTime: null` and `prepTime: 15`
- **When** the recipe is rendered in `RecipeCard`
- **Then** the card displays "Prep: 15 min" and "Cook: N/A" (both labels are present; neither is silently omitted)

#### Scenario: Cookbook recipe card and standalone/print layout show N/A for a zero value

- **Given** a recipe has `prepTime: 0`
- **When** the recipe is rendered inside a cookbook via `CookbookRecipeCard` or `CookbookStandaloneLayout` (including the print view)
- **Then** the rendered summary shows "N/A" for prep time rather than omitting it or showing "0m"

### Requirement: Performance of prep and cook time formatting

The system SHALL format prep and cook times with a synchronous function that performs no I/O.

#### Scenario: Latency budget

- **Given** normal rendering load
- **When** `formatMinutesOrNA` is called for each recipe card in a list or grid view
- **Then** the formatting adds no measurable rendering overhead (pure synchronous string function, no I/O)

### Requirement: Reliability of prep and cook time display

The system SHALL display "N/A" without failing when a recipe record has no `prepTime` or `cookTime` key.

#### Scenario: Recovery behavior

- **Given** a recipe record is missing the `prepTime`/`cookTime` keys entirely (e.g., malformed legacy data)
- **When** any of the four display components render that recipe
- **Then** `formatMinutesOrNA` treats the missing keys the same as `undefined` and renders "N/A" without throwing
