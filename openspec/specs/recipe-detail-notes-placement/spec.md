# recipe-detail-notes-placement Specification

## Purpose

Defines how public recipe notes render as a labeled `Notes` section positioned after `Instructions` and before `Nutrition` inside the shared `RecipeDetail` component.

## Requirements

### Requirement: Notes render as a labeled section

The system SHALL render recipe notes inside a distinct `Notes` section when a recipe has notes content.

#### Scenario: Notes heading appears with note content

- **Given** a recipe with non-empty notes content
- **When** the shared recipe detail component renders
- **Then** the UI shows a `Notes` section heading
- **And** the notes text appears within that section

#### Scenario: Notes section is omitted when notes are absent

- **Given** a recipe with no notes content
- **When** the shared recipe detail component renders
- **Then** the UI does not show a `Notes` section heading
- **And** no empty notes section container is rendered

### Requirement: Recipe detail section order includes notes after instructions

The system SHALL render recipe notes after the `Instructions` section and before the `Nutrition` section when notes are present.

#### Scenario: Notes follow instructions

- **Given** a recipe with instructions and notes
- **When** the shared recipe detail component renders
- **Then** the `Notes` section appears after the `Instructions` section

#### Scenario: Notes precede nutrition when both are present

- **Given** a recipe with instructions, notes, and nutrition data
- **When** the shared recipe detail component renders
- **Then** the `Notes` section appears before the `Nutrition` section

### Requirement: Reliability

Both the recipe detail route and the cookbook print route SHALL use the shared `RecipeDetail` component so notes follow the same section ordering contract in both contexts.

#### Scenario: Shared detail consumers stay aligned

- **Given** both the recipe detail route and cookbook print route use the shared `RecipeDetail` component
- **When** notes are rendered for a recipe in either context
- **Then** both contexts use the same notes section ordering contract
