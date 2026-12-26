# print-heading-density Specification

## Purpose

Defines shared print-only heading density tiers for recipe and cookbook print surfaces so printed headings use compact vertical rhythm without affecting screen typography or unrelated pages.

## Requirements

### Requirement: print-facing headings use shared density tiers

The system SHALL apply a shared print-heading density pattern to print-facing recipe and cookbook components so that printed output uses less vertical space while preserving readable hierarchy.

#### Scenario: Recipe section headings use the shared print section tier

- **Given** a recipe detail surface is rendered in a print-facing context
- **When** the user opens print preview or prints the page
- **Then** existing recipe section headings such as Ingredients, Instructions, Notes, and Nutrition use the shared print section-heading density treatment
- **And** the treatment reduces print-only size and spacing compared with the default screen styling

#### Scenario: Cookbook print headings use level-appropriate shared tiers

- **Given** a cookbook print view renders a cookbook title, chapter headings, or alphabetical index heading
- **When** the user opens print preview or prints the page
- **Then** those headings use the shared print-heading pattern with level-appropriate density tiers
- **And** major headings remain visually distinct from subordinate headings in print

### Requirement: print heading density remains print-only

The system SHALL scope heading density styling to print media and SHALL NOT alter screen typography.

#### Scenario: Screen layout remains unchanged

- **Given** a user views the recipe or cookbook pages on screen without printing
- **When** the page renders normally
- **Then** the non-print heading sizes and spacing remain unchanged

### Requirement: cookbook print surfaces favor page-efficient heading rhythm

The system SHALL render print-facing cookbook and recipe headings with a denser vertical rhythm than screen defaults, without applying a global heading reset to unrelated pages.

#### Scenario: Printed document fits headings more efficiently

- **Given** a cookbook print route includes a table of contents, recipe sections, and an alphabetical index
- **When** the document is printed
- **Then** the heading spacing in those print-facing surfaces is tighter than screen styling
- **And** the printed hierarchy remains easy to scan

#### Scenario: Density changes do not require global heading resets

- **Given** unrelated application pages also render heading elements
- **When** those pages are printed
- **Then** they are not affected by a global `h1`-`h6` print reset

### Requirement: Print heading density adds no runtime data overhead

The system SHALL implement print heading density as static styling without introducing additional network requests, data fetches, or pagination computations.

#### Scenario: No additional print data work is introduced

- **Given** the print-facing recipe and cookbook pages render
- **When** the print heading density classes are applied
- **Then** no additional network requests, data fetches, or pagination computations are triggered for heading styling

### Requirement: Print heading density regression coverage

The system SHALL cover the shared print-heading density classes on targeted recipe and cookbook heading elements with automated tests.

#### Scenario: Print heading contracts are regression-tested

- **Given** the unit test suite for `RecipeDetail` and `CookbookStandaloneLayout`
- **When** automated tests run
- **Then** tests verify the intended print-heading classes on targeted recipe and cookbook heading elements
- **And** regressions to those print hooks cause test failures
