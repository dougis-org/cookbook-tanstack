# recipe-export Specification

## Purpose

Defines the recipe JSON export button on the recipe detail page and the pretty-printed JSON formatting of exported recipe files.

## Requirements

### Requirement: Export button is visible on the recipe detail page

The system SHALL render an "Export" button on the recipe detail page alongside the existing action controls (edit, delete).

#### Scenario: Export button visible to all users

- **WHEN** a user views any recipe detail page
- **THEN** an Export button (or icon button) is visible in the action area, regardless of whether the user is logged in

### Requirement: Export file is correctly formatted JSON

The system SHALL produce pretty-printed, human-readable JSON (2-space indent) so the file is useful outside the application.

#### Scenario: JSON is valid and formatted

- **WHEN** the exported file is parsed by a JSON parser
- **THEN** it parses without error and top-level keys are indented with 2 spaces
