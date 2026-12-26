# source-switch-clears Specification

## Purpose

Ensures end-to-end test coverage verifying that switching a recipe away from the Personal source clears `personalSourceName` on the server.

## Requirements

### Requirement: E2E coverage — server normalization clears personalSourceName on source switch

The system SHALL verify that when a recipe owner saves the recipe with a non-Personal source, the server nulls `personalSourceName` rather than relying on client-side state, and a subsequent edit that re-selects Personal shows an empty name field.

#### Scenario: Source switch clears the personal name

- **Given** User A owns a recipe with source=Personal and personalSourceName="Aunt Mary"
- **When** User A opens the edit form, selects a non-Personal source, and saves the recipe
- **And** User A opens the edit form again and re-selects Personal
- **Then** the `recipes.byId` response no longer contains `"Aunt Mary"` and the Personal Name input (`getByLabel("Personal Name")`) has an empty value
