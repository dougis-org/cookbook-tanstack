# recipe-read Specification

## Purpose

Defines who can read a recipe's personal source name: it is returned only to the recipe's owner.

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

### Requirement: Performance of personal source name stripping

The system SHALL strip `personalSourceName` synchronously, in under 1ms per batch of recipes.

#### Scenario: Latency budget

- **Given** normal load
- **When** running the shared `sanitizeRecipePersonalSource` helper on query results
- **Then** the helper runs synchronously in under 1ms per batch

### Requirement: Reliability of personal source name stripping

The system SHALL strip `personalSourceName` without failing when a recipe has no usable owner.

#### Scenario: Recovery behavior

- **Given** a recipe has a missing/corrupted `userId` in the database
- **When** a query retrieves this recipe
- **Then** the system treats the recipe as owned by nobody and safely strips the `personalSourceName` without throwing errors
