# recipe-read Specification

## Purpose

To be written (TOOLS-16 task 7).

## Requirements

### Requirement: Strip personalSourceName from tRPC recipe responses

The system SHALL completely omit/strip `personalSourceName` from any tRPC response returning recipe data unless the authenticated viewer is the owner of the recipe.

#### Scenario: Owner viewing recipe

- **Given** the user is the owner of the recipe
- **When** the recipe is returned via tRPC (e.g. `byId`, `list`, or nested in a cookbook)
- **Then** the `personalSourceName` key is not stripped from the recipe object (the field is returned as defined on the underlying recipe)

#### Scenario: Different authenticated user viewing recipe

- **Given** the user is authenticated but is not the owner of the recipe
- **When** the recipe is returned via tRPC (e.g. `byId`, `list`, or nested in a cookbook)
- **Then** the `personalSourceName` key is completely absent from the returned object

#### Scenario: Anonymous visitor viewing recipe

- **Given** the visitor is not authenticated
- **When** the recipe is returned via tRPC (e.g. `byId`, `list`, or nested in a cookbook)
- **Then** the `personalSourceName` key is completely absent from the returned object

### Requirement: Performance

#### Scenario: Latency budget

- **Given** normal load
- **When** running the shared `sanitizeRecipePersonalSource` helper on query results
- **Then** the helper runs synchronously in under 1ms per batch

### Requirement: Security

See functional scenarios: "Owner viewing recipe", "Different authenticated user viewing recipe", "Anonymous visitor viewing recipe"

### Requirement: Reliability

#### Scenario: Recovery behavior

- **Given** a recipe has a missing/corrupted `userId` in the database
- **When** a query retrieves this recipe
- **Then** the system treats the recipe as owned by nobody and safely strips the `personalSourceName` without throwing errors
