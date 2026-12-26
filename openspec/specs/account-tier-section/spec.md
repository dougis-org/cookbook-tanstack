# account-tier-section Specification

## Purpose

Defines how the `/account` Status section displays the authenticated user's current tier, recipe and cookbook usage against tier limits, next-tier preview, and graceful error handling when usage fetching fails.

## Requirements

### Requirement: Account page displays current tier with usage vs. limit

The system SHALL render a tier section on `/account` for all authenticated users showing the current tier name and description, recipe count vs. limit, cookbook count vs. limit, and (for non-top tiers) a next-tier preview and pricing links.

#### Scenario: Usage section visible for Home Cook user

- **Given** an authenticated Home Cook user with 7 recipes and 1 cookbook
- **When** they visit `/account`
- **Then** the page shows:
  - Tier name "Home Cook" and its description
  - Recipe progress: 7 of 10
  - Cookbook progress: 1 of 1
  - A "next tier" section showing Prep Cook's limits
  - A link to `/pricing`

#### Scenario: Usage section visible for Executive Chef user

- **Given** an authenticated Executive Chef user with 500 recipes and 10 cookbooks
- **When** they visit `/account`
- **Then** the page shows recipe progress (500 of 2500) and cookbook progress (10 of 200), no "next tier" section (already at max), and the top-plan banner

#### Scenario: Usage section shows correct limits per tier

- **Given** a Sous Chef user
- **When** they visit `/account`
- **Then** recipe limit shown is 500 and cookbook limit shown is 25, sourced from `TIER_LIMITS['sous-chef']`

### Requirement: Account page fetches usage counts via `usage.getOwned`

The system SHALL call `trpc.usage.getOwned` to populate recipe and cookbook counts on the account page.

#### Scenario: Loading state during fetch

- **Given** an authenticated user visits `/account`
- **When** `usage.getOwned` is pending
- **Then** the tier section shows a loading indicator (skeleton or spinner); no crash

#### Scenario: Counts update after fetch resolves

- **Given** `usage.getOwned` resolves with `{ recipeCount: 3, cookbookCount: 1 }`
- **When** the component re-renders
- **Then** progress bars display 3 and 1 respectively

### Requirement: Graceful degradation on usage fetch failure

The system SHALL degrade gracefully and render an error message without crashing when `usage.getOwned` fails on the account page.

#### Scenario: Account page renders if `usage.getOwned` fails

- **Given** `usage.getOwned` returns an error (network failure, server error)
- **When** the account page renders
- **Then** the tier section degrades gracefully (e.g., shows "--" for counts or an error message); page does not crash
