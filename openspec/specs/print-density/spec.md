# print-density Specification

## Purpose

Defines print-only layout density rules for recipe detail and cookbook print views, including two-column ingredient lists, compact item and section spacing, print heading sizes, and the default page margin. Screen layout remains unchanged.

## Requirements

### Requirement: Ingredient 2-column layout in print

The system SHALL render the ingredient list as two balanced columns when printing.

#### Scenario: Ingredient list renders in 2 columns

- **Given** a recipe with multiple ingredients
- **When** the recipe is rendered in print context (cookbook print view or individual recipe print)
- **Then** the ingredient `<ul>` element has the `print:columns-2` and `print:gap-x-8` Tailwind classes applied

#### Scenario: Empty ingredient list does not break

- **Given** a recipe with no ingredients
- **When** the recipe is rendered in print context
- **Then** the fallback "No ingredients listed" text renders normally and the 2-column `<ul>` is not present in the DOM

### Requirement: Tighter ingredient spacing in print

The system SHALL use tighter per-item spacing for the ingredient list when printing.

#### Scenario: Ingredient list spacing is reduced in print

- **Given** a recipe with multiple ingredients
- **When** the recipe is rendered in print context
- **Then** the ingredient `<ul>` element includes the `print:space-y-1` class

### Requirement: Recipe title print size

The system SHALL render the recipe title at `print:text-xl` when printing.

#### Scenario: Recipe title uses smaller print size

- **Given** a recipe detail page or cookbook print view
- **When** the page is rendered
- **Then** the recipe title `<h1>` element's className includes `print:text-xl` and does NOT include `print:text-2xl`

### Requirement: Section heading print size

The system SHALL render Ingredients, Instructions, Notes, and Nutrition headings at `print:text-lg` when printing.

#### Scenario: Section headings use smaller print size

- **Given** a recipe with ingredients, instructions, notes, and nutrition data
- **When** the recipe is rendered
- **Then** each section `<h2>` element's className includes `print:text-lg` and does NOT include `print:text-xl`

### Requirement: Section bottom margin in print

The system SHALL apply `print:mb-4` to all recipe `<section>` elements when printing.

#### Scenario: All sections have tighter print margin

- **Given** a recipe with ingredients, instructions, notes, and nutrition sections
- **When** the recipe is rendered
- **Then** each `<section>` element's className includes `print:mb-4`

### Requirement: @page margin

The system SHALL apply a `1cm` default page margin when printing.

#### Scenario: Print page margin is 1cm

- **Given** `src/styles/print.css` is loaded
- **When** a page is printed
- **Then** the `@page` rule specifies `margin: 1cm`

### Requirement: Screen layout is unchanged

The system SHALL NOT alter screen (non-print) layout or visual appearance through print density utilities.

#### Scenario: Screen rendering unaffected

- **Given** a recipe detail page viewed in a browser (not print preview)
- **When** the page is rendered normally
- **Then** no `columns-2` layout is applied on screen and non-print spacing classes remain intact

### Requirement: Graceful degradation for minimal recipe content in print

The system SHALL render recipes cleanly in print when optional sections or ingredients are absent.

#### Scenario: Recipe with no optional sections prints cleanly

- **Given** a recipe with no notes, no nutrition data, and an empty ingredient list
- **When** the recipe is rendered in print context
- **Then** the page renders without errors and without an empty 2-column `<ul>` or broken layout
