# null-tier-edge-cases Specification

## Purpose

Define how content-limit enforcement defaults to the `home-cook` tier when an authenticated user's session has a `null` or `undefined` tier value.

## Requirements

### Requirement: Null-tier enforcement defaults to home-cook for recipes.create

The system SHALL treat an authenticated user with `tier: undefined` or `tier: null` identically to a home-cook user when enforcing the recipe creation limit.

#### Scenario: User with undefined tier is blocked at home-cook recipe limit

- **Given** an authenticated user whose session has `tier: undefined`
- **And** the user already owns 10 non-hidden recipes
- **When** the user calls `recipes.create`
- **Then** the mutation throws `PAYMENT_REQUIRED` with a `tier-wall/count-limit` cause

#### Scenario: enforceContentLimit with undefined tier applies home-cook limit

- **Given** a call to `enforceContentLimit(userId, undefined, false, 'recipes')`
- **And** the user owns 10 non-hidden recipes
- **When** the function executes
- **Then** it throws `PAYMENT_REQUIRED`

### Requirement: Null-tier enforcement defaults to home-cook for cookbooks.create

The system SHALL treat an authenticated user with `tier: undefined` when enforcing the cookbook creation limit identically to a home-cook user.

#### Scenario: User with undefined tier is blocked at home-cook cookbook limit

- **Given** an authenticated user whose session has `tier: undefined`
- **And** the user already owns 1 non-hidden cookbook
- **When** the user calls `cookbooks.create`
- **Then** the mutation throws `PAYMENT_REQUIRED` with a `tier-wall/count-limit` cause

### Requirement: Reliability of null-tier enforcement

All content-limit enforcement entry points SHALL evaluate `null` or `undefined` tier values as `home-cook` without throwing unhandled exceptions.

#### Scenario: Null-tier never causes an unhandled exception

- **Given** any enforcement entry point receives `tier: null` or `tier: undefined`
- **When** it evaluates the tier
- **Then** it produces the same result as `tier: 'home-cook'` with no thrown TypeError or unhandled promise rejection
