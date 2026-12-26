# recipe-models Specification

## Purpose

Defines the optional personal source name stored on a recipe: its length limit and how it is validated. Who can read it is defined in `recipe-read`, and when it is kept or cleared in `recipe-write`.

## Requirements

### Requirement: Recipe Personal Source Name

The system SHALL allow saving and retrieving an optional `personalSourceName` string for a Recipe, bounded to 80 characters.

#### Scenario: Valid personalSourceName

- **Given** a new or existing recipe being saved
- **When** the recipe uses the Personal source and the payload includes a `personalSourceName` of 80 characters or fewer
- **Then** the recipe is saved successfully and the field is returned when the owner reads the recipe

#### Scenario: Exceeds maxlength validation

- **Given** a new or existing recipe being saved
- **When** the payload includes a `personalSourceName` of 81 characters or more
- **Then** the save operation throws a Mongoose/Zod validation error

#### Scenario: Empty string representation

- **Given** a new or existing recipe being saved
- **When** the payload includes an empty string for `personalSourceName`
- **Then** the recipe is saved successfully without raising a validation error, and the empty string is semantically equivalent to "no name"

### Requirement: Reliability of personal source name validation

The system SHALL accept a corrected `personalSourceName` after an earlier save was rejected for exceeding the length limit.

#### Scenario: Recovery behavior

- **Given** a failed save due to validation (e.g., >80 chars)
- **When** the client retries with a shortened string
- **Then** the save succeeds
