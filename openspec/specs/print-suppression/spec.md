# print-suppression Specification

## Purpose

To be written (TOOLS-16 task 7).

## Requirements

### Requirement: Chiclets hidden in print media

The system SHALL hide all taxonomy and classification chiclets when `RecipeDetail` is rendered in a print media context.

#### Scenario: Chiclets suppressed in cookbook print view

- **Given** a cookbook print page (`/cookbooks/:id/print`) with recipes
  that have meal, course, preparation, and category badges
- **When** the page is rendered in print media (e.g., browser print preview or `@media print`)
- **Then** the chiclet wrapper element is not visible (has `display: none`)

#### Scenario: Chiclets suppressed when printing a recipe detail page

- **Given** a recipe detail page (`/recipes/:id`) with taxonomy chiclets
- **When** the page is rendered in print media
- **Then** the chiclet wrapper element is not visible

#### Scenario: Recipe with no chiclets is unaffected

- **Given** a recipe with no classification, meal, course, or preparation data
- **When** rendered in print media
- **Then** no errors occur and the layout is unchanged

### Requirement: Recipe card chrome hidden in print media

The system SHALL suppress `RecipeDetail`'s card background fill, rounded
corners, and drop shadow when rendered in a print media context, in both
the standalone recipe print path and the cookbook print path.

#### Scenario: Card chrome suppressed on standalone recipe print

- **Given** a recipe detail page (`/recipes/:id`)
- **When** the page is rendered in print media (e.g., browser print preview
  or `@media print`)
- **Then** the outer card wrapper renders with no background fill, no
  border-radius, and no box-shadow

#### Scenario: Card chrome suppressed in cookbook print view

- **Given** a cookbook print page (`/cookbooks/:id/print`) with one or more
  recipes
- **When** the page is rendered in print media
- **Then** each recipe's card wrapper renders with no background fill, no
  border-radius, and no box-shadow

#### Scenario: Recipe header image still renders correctly with chrome suppressed

- **Given** a recipe detail page for a recipe with an image
- **When** the page is rendered in print media
- **Then** the header image renders within its container with no visible
  overflow past the container's edges

### Requirement: Screen display of chiclets is unchanged

The system SHALL continue to display chiclets normally in all non-print (screen) contexts.

#### Scenario: Chiclets visible on screen

- **Given** a recipe detail page with taxonomy chiclets
- **When** viewed in a browser (screen media, not print)
- **Then** the chiclet wrapper and all badge children are visible and styled as before

### Requirement: Screen display of the recipe card is unchanged

The system SHALL continue to display `RecipeDetail`'s card background fill,
rounded corners, and drop shadow normally in all non-print (screen)
contexts.

#### Scenario: Card chrome visible on screen

- **Given** a recipe detail page
- **When** viewed in a browser (screen media, not print)
- **Then** the card wrapper's background fill, rounded corners, and drop
  shadow are visible and styled as before

### Requirement: Performance

No performance impact — this is a CSS utility class addition. No metrics needed.

### Requirement: Reliability

#### Scenario: No layout regression in screen view

- **Given** the existing `RecipeDetail` unit tests
- **When** the `print:hidden` class is added to the wrapper div
- **Then** all existing screen-mode tests continue to pass without modification

#### Scenario: No layout regression in screen view (card chrome)

- **Given** the existing `RecipeDetail` unit and e2e tests
- **When** print-scoped chrome-suppression classes are added to the
  wrapper div
- **Then** all existing screen-mode tests continue to pass without
  modification
