# recipe-form-spellcheck Specification

## Purpose

Defines which recipe form fields use the browser's native spellcheck.

## Requirements

### Requirement: Editable text fields in the recipe form enable native spellcheck

The system SHALL enable the native browser `spellcheck` attribute (via the bare `spellCheck` JSX boolean shorthand) on every editable free-text field in `RecipeForm.tsx`: `name` (title), `notes`, `ingredients`, `instructions`.

#### Scenario: Title field spellcheck enabled

- **Given** a user has `RecipeForm` rendered (create or edit mode)
- **When** the `name` (title) text input is inspected
- **Then** it has the attribute `spellcheck="true"`

#### Scenario: Free-text field spellcheck enabled

- **Given** a user has `RecipeForm` rendered (create or edit mode)
- **When** the `notes`, `ingredients`, and `instructions` textareas are inspected
- **Then** each has the attribute `spellcheck="true"`

#### Scenario: Non-text fields are unaffected

- **Given** a user has `RecipeForm` rendered
- **When** numeric inputs (`prepTime`, `cookTime`, `servings`, `calories`, `fat`, `cholesterol`, `sodium`, `protein`) and non-text controls (`classificationId`, `sourceId`, `difficulty` selects, `isPublic` checkbox) are inspected
- **Then** none of them have a `spellCheck` prop
