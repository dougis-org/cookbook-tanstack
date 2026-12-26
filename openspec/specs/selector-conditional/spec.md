# selector-conditional Specification

## Purpose

Verify through Playwright E2E tests that `RecipeSourcePicker` on the recipe form conditionally reveals the "Personal Name" input only when the "Personal" source is selected and hides it when cleared.

## Requirements

### Requirement: E2E coverage — RecipeSourcePicker conditionally reveals Personal Name input

The system SHALL verify via Playwright E2E tests that the Personal Name input only appears in the recipe form when the Personal source is selected.

#### Scenario: Personal Name input hidden when no source selected

- **Given** User A is on the new recipe form (`/recipes/new`) with no source selected
- **When** the page loads
- **Then** the Personal Name input (`getByLabel("Personal Name")`) is not visible in the DOM

#### Scenario: Personal Name input revealed when Personal source is selected

- **Given** User A is on the new recipe form with no source selected
- **When** User A selects the "Personal" source via `RecipeSourcePicker`
- **Then** the Personal Name input becomes visible

#### Scenario: Personal Name input hidden again after clearing source

- **Given** User A has the Personal source selected (Personal Name input is visible)
- **When** User A clicks the "Clear option" button to clear the source
- **Then** the Personal Name input is no longer visible

### Requirement: Reliability

The system SHALL synchronize Playwright interactions with `RecipeSourcePicker`'s asynchronous source loading so the conditional reveal test executes without race conditions.

#### Scenario: Conditional renders correctly without timing issues

- **Given** `RecipeSourcePicker` loads source options asynchronously via tRPC
- **When** the E2E helper selects the "Personal" option after the dropdown populates
- **Then** the option is present before Playwright clicks it, eliminating race conditions
