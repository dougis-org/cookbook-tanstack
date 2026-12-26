# privacy-contract Specification

## Purpose

Defines end-to-end Playwright verification requirements for `personalSourceName` privacy across owner, cross-user, and unauthenticated sessions at both the DOM and tRPC network response levels.

## Requirements

### Requirement: E2E coverage — owner view of personalSourceName

The system SHALL verify that a recipe owner sees the personal source name in the UI after saving.

#### Scenario: Owner happy path

- **Given** User A is authenticated and has created a recipe with source=Personal and personalSourceName="Aunt Mary" (public recipe)
- **When** User A reloads the recipe detail page
- **Then** the page displays text matching `/Personal.*·.*Aunt Mary/` in the source line

### Requirement: E2E coverage — cross-user privacy at the network level

The system SHALL verify that a non-owner user does not receive `personalSourceName` in the DOM or in the tRPC API response.

#### Scenario: User B DOM check

- **Given** User A owns a public Personal recipe with personalSourceName="Aunt Mary"
- **When** User B (a different authenticated user) navigates to that recipe's detail page
- **Then** the page shows "Personal" as the source, with no "Aunt Mary" text visible in the DOM

#### Scenario: User B network-level check

- **Given** User A owns a public Personal recipe with personalSourceName="Aunt Mary"
- **When** User B makes a GET request to `/api/trpc/recipes.byId?batch=1&input=<encoded-id>` with their session cookie
- **Then** the raw HTTP response body does not contain the string "Aunt Mary"

### Requirement: E2E coverage — unauthenticated privacy at the network level

The system SHALL verify that an unauthenticated viewer does not receive `personalSourceName` in the DOM or in the tRPC API response.

#### Scenario: Unauthenticated DOM check

- **Given** User A owns a public Personal recipe with personalSourceName="Aunt Mary"
- **When** an unauthenticated visitor (no session cookie) navigates to that recipe's detail page
- **Then** the page shows "Personal" as the source, with no "Aunt Mary" text visible in the DOM

#### Scenario: Unauthenticated network-level check

- **Given** User A owns a public Personal recipe with personalSourceName="Aunt Mary"
- **When** an unauthenticated request is made to `/api/trpc/recipes.byId?batch=1&input=<encoded-id>` (no session cookie)
- **Then** the raw HTTP response body does not contain the string "Aunt Mary"

### Requirement: Personal source privacy E2E reliability

The system SHALL synchronize personal source privacy E2E checks with explicit Playwright state and network awaits rather than fixed timeouts so the suite runs reliably in CI.

#### Scenario: Stable in CI across runs

- **Given** the E2E test suite runs against a live dev server with a seeded "Personal" source
- **When** `src/e2e/personal-source-privacy.spec.ts` executes
- **Then** all scenarios pass without fixed sleep timeouts, using explicit URL, locator, and `page.request` awaits
