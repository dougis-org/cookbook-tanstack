# serving-controls-location Specification

## Purpose

Render inline serving adjustment controls (`[-]`, `[+]`, and conditional `Reset`) in the Servings cell of `RecipeDetail`'s meta grid, proportionally scaling ingredient quantities in session-only state and resetting when navigating to a different recipe.

## Requirements

### Requirement: Serving controls render in the meta grid Servings cell

The system SHALL render `[-]`, `[+]`, and conditional `Reset` buttons inside the Servings meta cell of the Recipe Meta grid, not in the Ingredients section.

#### Scenario: Controls appear in meta grid at default state

- **Given** a recipe with `servings: 4` is displayed in `RecipeDetail`
- **When** the page renders
- **Then** `[-]` (aria-label "Decrease servings") and `[+]` (aria-label "Increase servings") buttons are present
- **And** the displayed servings count is `4`
- **And** no serving adjuster widget appears in or above the Ingredients section

#### Scenario: Reset button absent at default

- **Given** a recipe with `servings: 4` is displayed
- **When** `currentServings` equals `recipe.servings` (default state)
- **Then** no `Reset` button is rendered

#### Scenario: Reset button appears after adjustment

- **Given** a recipe with `servings: 4` is displayed
- **When** the user clicks `[+]` (Increase servings)
- **Then** a `Reset` button becomes visible in the Servings meta cell

#### Scenario: Reset button disappears after reset

- **Given** a recipe with `servings: 4` and `currentServings: 5`
- **When** the user clicks `Reset`
- **Then** `currentServings` returns to `4`
- **And** the `Reset` button is no longer rendered

#### Scenario: No controls when recipe has no servings

- **Given** a recipe with `servings: null` or `servings: undefined`
- **When** the page renders
- **Then** the Servings meta cell displays "N/A" with no `[-]`, `[+]`, or `Reset` buttons

### Requirement: Ingredient display uses scaled quantities

The system SHALL recalculate and display scaled ingredient quantities proportionally based on `currentServings` managed in `RecipeDetail`, rounding numeric values to at most 2 decimal places and leaving non-numeric lines unchanged.

#### Scenario: Ingredient scaling still works after relocation

- **Given** a recipe with `servings: 2` and ingredient `"2 cups flour"`
- **When** the user clicks `[+]` (Increase servings) once
- **Then** the ingredient list displays `"3 cups flour"`

#### Scenario: Ingredients display at original scale at default

- **Given** a recipe with `servings: 2` and ingredient `"2 cups flour"`
- **When** `currentServings` equals `recipe.servings` (default)
- **Then** the ingredient list displays `"2 cups flour"`

#### Scenario: Quantities are rounded to 2 decimal places

- **Given** a recipe whose serving ratio produces a repeating decimal
- **When** `scaleQuantity` scales the ingredient line
- **Then** the displayed quantity is rounded to at most 2 decimal places (e.g. `0.33` rather than `0.3333...`)

#### Scenario: Non-numeric ingredient quantities are unchanged

- **Given** an ingredient line without a leading numeric quantity (e.g. `"Salt to taste"`)
- **When** the serving count changes
- **Then** the ingredient line is displayed unchanged

### Requirement: Serving adjustment is session-only and not persisted

The system SHALL NOT save serving size adjustments to the database; on page reload, the serving count SHALL return to the recipe's default value.

#### Scenario: Reload resets to original

- **Given** the user has adjusted servings on a recipe detail page
- **When** the user reloads the page
- **Then** the Servings meta cell displays the recipe's original serving count again

### Requirement: Reliability — reset on recipe navigation

The system SHALL reset `currentServings` to the new recipe's default serving count whenever the `recipe` prop changes.

#### Scenario: currentServings resets when recipe prop changes

- **Given** `RecipeDetail` is rendered with recipe A (`servings: 2`) and user has set `currentServings` to `5`
- **When** the component re-renders with recipe B (`servings: 4`)
- **Then** `currentServings` resets to `4` (recipe B's default)
- **And** ingredients display at recipe B's default scale
