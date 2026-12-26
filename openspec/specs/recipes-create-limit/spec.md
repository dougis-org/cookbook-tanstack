# recipes-create-limit Specification

## Purpose

Enforce tier-based active recipe count limits on `recipes.create`, excluding hidden and pending recipes while allowing admin bypass and returning `hiddenByTier` in the response.

## Requirements

### Requirement: Recipe creation limit enforced by tier

The system SHALL reject `recipes.create` with a `PAYMENT_REQUIRED` tier-wall error when the authenticated user's active recipe count is at or above their tier limit.

#### Scenario: At-limit rejection

- **Given** an authenticated user with tier `home-cook` (limit: 10) who owns exactly 10 active recipes (not deleted, not `hiddenByTier: true`)
- **When** the user calls `recipes.create`
- **Then** the mutation throws `TRPCError` with code `PAYMENT_REQUIRED` and `cause: { type: 'tier-wall', reason: 'count-limit' }`

#### Scenario: Under-limit success

- **Given** an authenticated user with tier `home-cook` (limit: 10) who owns 9 active recipes
- **When** the user calls `recipes.create` with a valid name
- **Then** the mutation succeeds and returns the new recipe document

#### Scenario: Admin bypass

- **Given** an authenticated user with `isAdmin: true` who owns 10 active recipes (at `home-cook` limit)
- **When** the user calls `recipes.create`
- **Then** the mutation succeeds regardless of count

#### Scenario: `hiddenByTier` docs excluded from count

- **Given** an authenticated user with tier `home-cook` (limit: 10) who owns 10 recipes, of which 1 has `hiddenByTier: true`
- **When** the user calls `recipes.create`
- **Then** the mutation succeeds (active count is 9, under limit)

#### Scenario: Missing tier defaults to `home-cook`

- **Given** an authenticated user with `tier: undefined` who owns 10 active recipes
- **When** the user calls `recipes.create`
- **Then** the mutation throws `PAYMENT_REQUIRED` (defaulted to `home-cook` limit of 10)

### Requirement: `recipes.create` response shape

The system SHALL include `hiddenByTier` (boolean) in the `recipes.create` response.

#### Scenario: New recipe has `hiddenByTier: false`

- **Given** an authenticated user under their recipe limit
- **When** the user calls `recipes.create`
- **Then** the response includes `hiddenByTier: false`

### Requirement: Security

The system SHALL enforce recipe creation limits server-side using the authenticated session's `isAdmin` and `tier` fields so non-admin users cannot bypass limits via request input.

#### Scenario: Limit not bypassable by non-admin authenticated user

- **Given** an authenticated user with `isAdmin: false` at their recipe limit
- **When** the user calls `recipes.create`
- **Then** the mutation returns `PAYMENT_REQUIRED`; the user cannot influence the isAdmin flag through request input

### Requirement: Reliability

The system SHALL tolerate concurrent `recipes.create` requests near the tier limit without crashing or requiring distributed locks.

#### Scenario: Race condition tolerance

- **Given** two concurrent `recipes.create` calls for a user at `limit - 1`
- **When** both calls pass the count check simultaneously
- **Then** at most one over-limit document is created; no error is thrown during the race (accepted tolerance per spec)
