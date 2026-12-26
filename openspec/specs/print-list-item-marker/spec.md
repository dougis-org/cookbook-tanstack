# print-list-item-marker Specification

## Purpose

Defines the shared `.print-list-item` CSS marker treatment for recipe ingredient and instruction items in print output while preserving container column layouts, pagination guards, and on-screen markers.

## Requirements

### Requirement: Shared print marker class drives both ingredient and instruction list items

The system SHALL apply a single shared CSS class, `.print-list-item`, to both the recipe ingredient `<li>` and the recipe instruction `<li>` elements, and that class SHALL be the sole source of print-time marker appearance and item-level left-alignment for both sections.

#### Scenario: Ingredient list item carries the shared class

- **Given** a recipe with at least one ingredient line is rendered
- **When** the page markup is inspected
- **Then** each non-spacer ingredient `<li>` (`.recipe-ingredient-item`) carries the `.print-list-item` class

#### Scenario: Instruction list item carries the shared class

- **Given** a recipe with at least one instruction step is rendered
- **When** the page markup is inspected
- **Then** each non-spacer instruction `<li>` (`.recipe-instruction-step`) carries the `.print-list-item` class

#### Scenario: Spacer items do not carry the shared class

- **Given** a recipe's ingredients or instructions contain a blank-line spacer row
- **When** the page markup is inspected
- **Then** the spacer `<li>` (`.recipe-ingredient-spacer` or `.recipe-instruction-spacer`) does not carry `.print-list-item` and renders no marker

### Requirement: Print marker is smaller than the current ingredient dot and left-aligned

The system SHALL render, in print only, a marker for each `.print-list-item` that is visually smaller than the on-screen ingredient dot (8px, 12px margin) and positioned close enough to the left edge that the item text reads as left-aligned with the section heading above it.

#### Scenario: Ingredient marker footprint shrinks in print

- **Given** a recipe detail page with ingredients is rendered
- **When** the user opens print preview or prints the page
- **Then** the combined marker width and gap before ingredient text is visibly smaller than the on-screen ~20px offset (8px dot + 12px margin)
- **And** the ingredient text begins close enough to the page margin to read as left-aligned with the "Ingredients" heading

#### Scenario: Existing literal ingredient dot span is not double-rendered in print

- **Given** the ingredient `<li>` markup includes both the on-screen dot `<span>` and the `.print-list-item` marker
- **When** the user opens print preview or prints the page
- **Then** exactly one marker per ingredient line is visible (the on-screen dot `<span>` is hidden in print via `print:hidden`, and the `.print-list-item` marker is the only one rendered)

### Requirement: Instruction steps render a print-only delimiter marker

The system SHALL render a small marker before each instruction step's text in print, using the same shared marker treatment as the ingredient list, so that consecutive steps are visually delimited.

#### Scenario: Instruction step shows a marker in print where none existed before

- **Given** a recipe detail page with two or more instruction steps is rendered
- **When** the user opens print preview or prints the page
- **Then** each instruction step displays a small marker immediately before its step text
- **And** the on-screen numbered circle badge remains hidden in print

#### Scenario: Instruction marker does not increase vertical spacing between steps

- **Given** a recipe detail page with three or more instruction steps is rendered
- **When** the user opens print preview or prints the page
- **Then** the vertical space between consecutive instruction steps remains `print:space-y-1`

### Requirement: Container-level print layout is unaffected by the shared item class

The system SHALL NOT change the ingredient list's two-column print layout or the instruction list's single-column print layout as a result of the shared `.print-list-item` class.

#### Scenario: Ingredients remain two-column in print

- **Given** a recipe detail page with a long ingredient list is rendered
- **When** the user opens print preview or prints the page
- **Then** the ingredient list still renders in two columns (`print:columns-2`)

#### Scenario: Instructions remain single-column in print

- **Given** a recipe detail page with a long instruction list is rendered
- **When** the user opens print preview or prints the page
- **Then** the instruction list still renders in a single column

### Requirement: No on-screen visual change to either section

The system SHALL NOT alter the on-screen (non-print) appearance of the ingredient list's dot marker or the instruction list's numbered circle badge.

#### Scenario: Ingredient dot unchanged on screen

- **Given** a recipe detail page with ingredients is rendered in a normal (non-print) browser view
- **When** the page is viewed on screen
- **Then** each ingredient still displays its accent-colored dot

#### Scenario: Instruction numbered badge unchanged on screen

- **Given** a recipe detail page with instructions is rendered in a normal (non-print) browser view
- **When** the page is viewed on screen
- **Then** each instruction step still displays its numbered circle badge

### Requirement: Single CSS definition for print list item markers

The system SHALL define `.print-list-item` marker, gap, and alignment styling in a single rule set in `src/styles/print.css` shared by both ingredient and instruction list items.

#### Scenario: Print marker styling is defined in exactly one place

- **Given** `src/components/recipes/RecipeDetail.tsx` and `src/styles/print.css`
- **When** the print marker styling is inspected
- **Then** `.print-list-item` marker, gap, and alignment rules exist in one CSS rule set in `src/styles/print.css`, referenced by class name from both ingredient and instruction `<li>` elements
- **And** no duplicate section-specific marker CSS exists

### Requirement: Print list item pagination reliability

The system SHALL preserve `break-inside: avoid` pagination protection on ingredient and instruction list items when printing.

#### Scenario: Print pagination behavior unaffected

- **Given** a printed recipe or cookbook spans multiple pages
- **When** the user prints the page
- **Then** `break-inside: avoid` and `page-break-inside: avoid` on `.recipe-ingredient-item` and `.recipe-instruction-step` prevent a list item from splitting across a page boundary
