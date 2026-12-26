# cookbook-print-e2e-validation Specification

## Purpose

Defines end-to-end test validation requirements for the private cookbook print route under tier-based public-only creation rules.

## Requirements

### Requirement: valid private cookbook print fixture

The system SHALL ensure the private cookbook print-route E2E scenario creates or seeds a cookbook that is actually private under the current tier entitlement rules.

#### Scenario: fixture creates private cookbook through allowed setup

- **Given** public-only creation enforcement is active for `home-cook` and `prep-cook` users
- **When** the private cookbook print-route E2E prepares its test cookbook
- **Then** the setup uses a tier/admin/direct fixture path capable of producing `isPublic: false`
- **And** the cookbook used by the anonymous print-route assertion is private

#### Scenario: fixture does not depend on restricted-tier private creation

- **Given** a default registered user has `tier: 'home-cook'`
- **When** the private cookbook print-route E2E needs a private cookbook fixture
- **Then** the test does not rely on that default user creating a private cookbook through `cookbooks.create`

### Requirement: private cookbook print-route validation

The system SHALL continue to verify that anonymous users cannot view private cookbook print routes, using fixture setup that remains valid after public-only creation enforcement.

#### Scenario: anonymous user sees not-found state for private cookbook print route

- **Given** a cookbook exists with `isPublic: false`
- **And** the browser has no authenticated user session
- **When** the browser navigates to `/cookbooks/:cookbookId/print?displayonly=1`
- **Then** the page shows `Cookbook not found`
- **And** private cookbook content is not visible

### Requirement: Performance of private cookbook print E2E fixture

The private cookbook print-route E2E fixture SHALL remain scoped to the affected test without adding unnecessary cross-suite setup or long-running global dependencies.

#### Scenario: affected E2E remains focused

- **Given** the fix targets one private cookbook print-route scenario
- **When** the affected Playwright spec is run
- **Then** the fixture setup does not add unnecessary cross-suite setup or new long-running global dependencies

### Requirement: Security of private cookbook print route

An unauthenticated request to a private cookbook print route SHALL NOT expose private cookbook metadata, recipe entries, or print content.

#### Scenario: anonymous private print-route access denied

- **Given** an unauthenticated browser context
- **When** the browser requests a private cookbook print route
- **Then** the route does not expose private cookbook metadata, recipe entries, or print content

### Requirement: Reliability of private cookbook print E2E

The private cookbook print-route scenario in `src/e2e/cookbooks-print.spec.ts` SHALL pass deterministically in CI and locally without relying on retries.

#### Scenario: CI validates corrected fixture

- **Given** the corrected fixture setup is committed
- **When** `src/e2e/cookbooks-print.spec.ts` runs in CI or locally with the configured test environment
- **Then** the private cookbook print-route scenario passes without relying on retry success
