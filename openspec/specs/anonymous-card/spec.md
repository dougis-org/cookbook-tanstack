# anonymous-card Specification

## Purpose

Defines the exclusion of the `anonymous` tier from the `/pricing` page so only the four user subscription tier cards are rendered.

## Requirements

### Requirement: Anonymous tier card is not rendered on the pricing page

The system SHALL NOT render a tier card for the `anonymous` tier on the pricing page.

#### Scenario: Anonymous visitor does not see an anonymous tier card

- **Given** the user is not authenticated
- **When** the pricing page is rendered
- **Then** `screen.queryByTestId('tier-card-anonymous')` returns null

#### Scenario: Authenticated user does not see an anonymous tier card

- **Given** a user is authenticated with any tier
- **When** the pricing page is rendered
- **Then** `screen.queryByTestId('tier-card-anonymous')` returns null

### Requirement: Pricing page renders 4 tier cards (not 5)

The system SHALL render exactly 4 tier cards: home-cook, prep-cook, sous-chef, executive-chef.

#### Scenario: Correct number of tier cards displayed

- **Given** any session state (authenticated or anonymous)
- **When** the pricing page is rendered
- **Then** exactly 4 elements with `data-testid` matching `tier-card-*` are present in the DOM
