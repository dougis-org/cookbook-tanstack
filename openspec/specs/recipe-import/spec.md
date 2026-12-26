# recipe-import Specification

## Purpose

Defines importing a recipe from an exported JSON file on the `/import` page: choosing the file, confirming the import, and handling files from a different export version. Which tiers may import is defined in `import-tier-gate`.

## Requirements

### Requirement: Import page is accessible via navigation

The system SHALL provide an `/import` route that renders a dedicated recipe import page, linked from the recipe list and the header navigation for signed-in users who are entitled to import.

#### Scenario: User navigates to import page

- **GIVEN** a signed-in, verified user who is entitled to import
- **WHEN** the user clicks an Import Recipe link in the recipe list or header navigation
- **THEN** the `/import` page renders with a file upload area and instructions

### Requirement: User can upload a JSON file via drag-and-drop or file picker

The system SHALL provide a file upload area that accepts `.json` files only, supporting both drag-and-drop and click-to-browse interactions.

#### Scenario: Drag and drop a valid JSON file

- **WHEN** the user drops a `.json` file onto the upload area
- **THEN** the file is accepted and its contents are read

#### Scenario: Click to browse and select a file

- **WHEN** the user clicks the upload area and selects a `.json` file via the file picker
- **THEN** the file is accepted and its contents are read

#### Scenario: Non-JSON file is rejected

- **WHEN** the user attempts to upload a file that is not `.json`
- **THEN** the file is rejected and an error message is displayed
- **AND** no further processing occurs

### Requirement: Confirming import creates a new recipe

The system SHALL, on confirm, call the `recipes.import` tRPC mutation, which creates a new recipe document in MongoDB from the parsed data.

#### Scenario: Successful import

- **WHEN** the user clicks Confirm Import in the preview modal and the mutation succeeds
- **THEN** a new recipe is created, the modal closes, and the user is navigated to the new recipe's detail page

#### Scenario: Server validation failure

- **WHEN** the server rejects the import data (e.g. a schema violation)
- **THEN** the modal displays the server error and remains open
- **AND** no recipe is created

### Requirement: Import handles schema version mismatches gracefully

The system SHALL detect when the `_version` field in the import file does not match the current export version and display a warning, while still allowing the import if the data is valid.

#### Scenario: Import from a different version

- **WHEN** a JSON file with `_version` different from the current version is uploaded and validates successfully
- **THEN** a warning banner is shown in the preview modal noting the version difference
- **AND** the Confirm Import button remains enabled
