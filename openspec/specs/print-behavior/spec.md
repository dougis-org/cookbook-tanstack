# print-behavior Specification

## Purpose

Define print-time CSS suppression of serving adjuster controls in `RecipeDetail` so printed recipes and the cookbook print route show default servings without a `hideServingAdjuster` prop.

## Requirements

### Requirement: Serving controls suppressed in print via CSS

The system SHALL apply `print:hidden` to the `[-]`, `[+]`, and `Reset` buttons so they are invisible when the page is printed.

#### Scenario: Controls hidden at print time

- **Given** a recipe is displayed in `RecipeDetail`
- **When** the browser's print stylesheet is active (e.g., `@media print`)
- **Then** the `[-]`, `[+]`, and `Reset` buttons are not visible in the printed output

#### Scenario: Servings count is visible in print

- **Given** a recipe with `servings: 4` rendered in `RecipeDetail`
- **When** the browser's print stylesheet is active
- **Then** the number `4` (the servings count) is visible in the Servings meta cell

### Requirement: Print route does not require `hideServingAdjuster` prop

The system SHALL suppress serving controls in the cookbook print route via CSS alone, without requiring a `hideServingAdjuster` prop on `RecipeDetail`.

#### Scenario: Print route renders RecipeDetail without hideServingAdjuster

- **Given** the cookbook print route (`/cookbooks/:id/print`)
- **When** it renders `RecipeDetail` for each recipe
- **Then** no `hideServingAdjuster` prop is passed (the prop no longer exists)
- **And** controls are suppressed by `print:hidden` CSS when the page prints

#### Scenario: Ingredients print at default scale

- **Given** the cookbook print route renders a recipe with `servings: 4` and ingredient `"2 cups flour"`
- **When** the page loads fresh (no user interaction)
- **Then** `currentServings` equals `4` (the recipe default)
- **And** ingredients are displayed at their original unscaled quantities
