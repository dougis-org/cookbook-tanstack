# admin-tier-integration Specification

## Purpose

Defines end-to-end visibility reconciliation when an admin changes a user's tier via `admin.users.setTier` and the user subsequently queries `recipes.list`.

## Requirements

### Requirement: Full admin→setTier→reconcile→list path produces correct visible recipe count

The system SHALL, after an admin changes a user's tier via `admin.users.setTier`, produce a correct `recipes.list` response that reflects the reconciled visibility state.

#### Scenario: Downgrade from sous-chef to home-cook hides over-limit recipes

- **Given** a user with 15 recipes (created with staggered timestamps, oldest first)
- **When** an admin calls `admin.users.setTier({ userId, tier: 'home-cook' })`
- **And** the user calls `recipes.list`
- **Then** the list returns exactly 10 recipes (the 10 oldest)
- **And** 5 recipes have `hiddenByTier: true` in the database (the 5 newest)

#### Scenario: Upgrade from home-cook to executive-chef restores all hidden recipes

- **Given** a user who was downgraded to home-cook and has 5 hidden recipes
- **When** an admin calls `admin.users.setTier({ userId, tier: 'executive-chef' })`
- **And** the user calls `recipes.list`
- **Then** the list returns all 15 recipes
- **And** no recipe has `hiddenByTier: true` in the database

#### Scenario: Oldest recipes are preserved on downgrade (not newest)

- **Given** a user with 15 recipes, each created 1 second apart (recipe-0 oldest, recipe-14 newest)
- **When** an admin calls `admin.users.setTier({ userId, tier: 'home-cook' })`
- **Then** recipes 0–9 (oldest 10) are visible in `recipes.list`
- **And** recipes 10–14 (newest 5) have `hiddenByTier: true`
