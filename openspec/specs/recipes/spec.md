# recipes Specification

## Purpose

Enforce tier-based public/private visibility rules on recipe creation, import, and update mutations so users without private-content entitlements cannot persist private recipes.

## Requirements

### Requirement: recipe creation visibility enforcement

The system SHALL coerce `isPublic` to `true` when a user with a tier that cannot create private content attempts to create a recipe.

#### Scenario: Home Cook creates private recipe
- **Given** an authenticated user with `tier: 'home-cook'`
- **When** calling `recipes.create` with `isPublic: false`
- **Then** the recipe is saved with `isPublic: true`
- **And** no error is returned to the user

#### Scenario: Sous Chef creates private recipe
- **Given** an authenticated user with `tier: 'sous-chef'`
- **When** calling `recipes.create` with `isPublic: false`
- **Then** the recipe is saved with `isPublic: false`

### Requirement: recipe import visibility enforcement

The system SHALL coerce `isPublic` to `true` as defense-in-depth in `recipes.import` when a non-admin user without the `canCreatePrivate` entitlement reaches the visibility check, after the `canImport` tier gate has been evaluated.

#### Scenario: Non-entitled user attempting private import is blocked or coerced
- **Given** an authenticated non-admin user with a tier that lacks `canImport` or `canCreatePrivate`
- **When** calling `recipes.import` with `isPublic: false`
- **Then** users below `executive-chef` are rejected by the `canImport` gate with `PAYMENT_REQUIRED`
- **And** if a non-admin user without `canCreatePrivate` passes the import gate, `isPublic` is coerced to `true` before saving

### Requirement: recipe update visibility enforcement

The system SHALL reject setting `isPublic` to `false` when a user with a tier that cannot create private content attempts to update a recipe.

#### Scenario: Home Cook attempts to make recipe private
- **Given** an authenticated user with `tier: 'home-cook'`
- **And** an existing recipe owned by this user
- **When** calling `recipes.update` with `isPublic: false`
- **Then** a `TRPCError` with code `PAYMENT_REQUIRED` and `cause: { type: 'tier-wall', reason: 'private-content' }` is thrown
- **And** the recipe remains public in the database

#### Scenario: Admin attempts to make recipe private
- **Given** an authenticated user with `isAdmin: true` and `tier: 'home-cook'`
- **And** an existing recipe owned by this user
- **When** calling `recipes.update` with `isPublic: false`
- **Then** the recipe is updated to `isPublic: false`

### Requirement: Security

The system SHALL enforce recipe visibility constraints on the server so clients cannot bypass tier limits to create or update private recipes.

#### Scenario: Visibility bypass prevention
- **Given** a user with `tier: 'home-cook'`
- **When** attempting to bypass client-side limits to create private content
- **Then** the server enforces visibility constraints as defined in the requirements
