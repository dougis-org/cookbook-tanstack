# print-instruction-numbering Specification

## Purpose

Defines print-only formatting for recipe instruction steps: hiding on-screen numbered circle badges, reducing vertical spacing between steps, and rendering step text left-aligned after a compact delimiter marker.

## Requirements

### Requirement: Print output hides the instruction step number badge

The system SHALL hide the numbered circle badge on recipe instruction steps when the recipe detail page is rendered in a print-facing context (print preview or printed page), while leaving the badge visible and unchanged on screen.

#### Scenario: Instruction badge is hidden in print preview

- **Given** a recipe detail page with two or more instruction steps is rendered
- **When** the user opens print preview or prints the page
- **Then** the numbered circle badge that normally precedes each instruction step is not rendered
- **And** no other instruction content (step text) is hidden or altered

#### Scenario: Instruction badge remains visible on screen

- **Given** a recipe detail page with two or more instruction steps is rendered in a normal (non-print) browser view
- **When** the page is viewed on screen
- **Then** each instruction step still displays its numbered circle badge
- **And** screen spacing and layout of the instructions list are unchanged

### Requirement: Print output uses reduced vertical spacing between instruction steps

The system SHALL reduce the vertical spacing between instruction steps when printed, relative to the spacing used on screen, while leaving blank-line spacer rows unaffected.

#### Scenario: Instruction steps are more vertically compact in print

- **Given** a recipe detail page with three or more instruction steps is rendered
- **When** the user opens print preview or prints the page
- **Then** the vertical space between consecutive instruction steps is visibly reduced compared with the screen rendering
- **And** the reduced spacing matches the print density used for the ingredients list (`print:space-y-1`)

#### Scenario: Spacer rows between instruction steps are unaffected

- **Given** a recipe's instructions include one or more blank-line spacer rows between steps
- **When** the user opens print preview or prints the page
- **Then** the spacer rows continue to render as blank vertical space
- **And** the spacer rows are not given a number badge or delimiter marker

### Requirement: Print output renders instruction step text left-aligned after a small delimiter marker

The system SHALL render each instruction step's text starting immediately after a small print-only delimiter marker (shared with the ingredient list via `.print-list-item`), with the marker and text reading as left-aligned against the instructions block's left edge.

#### Scenario: Instruction text sits left-aligned with a marker prefix in print

- **Given** a recipe detail page with instruction steps is rendered
- **When** the user opens print preview or prints the page
- **Then** each instruction step displays a small marker followed immediately by its step text, both starting at the left edge of the instructions content area
- **And** the gap between the marker and the text is limited to the shared `.print-list-item` spacing

#### Scenario: No numbered badge gap remains

- **Given** a recipe detail page with instruction steps is rendered
- **When** the user opens print preview or prints the page
- **Then** there is no leftover horizontal gap sized for the original numbered circle badge — only the smaller `.print-list-item` marker gap is present

### Requirement: Instruction print styling avoids JS print detection

The system SHALL implement instruction print styling using Tailwind `print:` utilities in `RecipeDetail` and the shared `.print-list-item` rules in `src/styles/print.css`, without JavaScript-based print-mode detection or additional print stylesheets.

#### Scenario: Print styling uses CSS utilities and the existing print stylesheet

- **Given** `src/components/recipes/RecipeDetail.tsx` and `src/styles/print.css`
- **When** instruction print behavior is inspected
- **Then** badge hiding and spacing use Tailwind `print:` utilities in JSX, the delimiter marker uses `.print-list-item` in `src/styles/print.css`, and no JS-based print-mode detection is used
