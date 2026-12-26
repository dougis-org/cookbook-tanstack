# cookbooks Specification

## Purpose

Defines server-side tier visibility enforcement on `cookbooks.create` and `cookbooks.update` so restricted tiers cannot create or switch cookbooks to private.

## Requirements

### Requirement: cookbook creation visibility enforcement

The system SHALL coerce `isPublic` to `true` when a user with a tier that cannot create private content attempts to create a cookbook.

#### Scenario: Home Cook creates private cookbook

- **Given** an authenticated user with `tier: 'home-cook'`
- **When** calling `cookbooks.create` with `isPublic: false`
- **Then** the cookbook is saved with `isPublic: true`
- **And** no error is returned to the user

### Requirement: cookbook update visibility enforcement

The system SHALL reject setting `isPublic` to `false` with a `PAYMENT_REQUIRED` error (and tier-wall cause) when a user with a tier that cannot create private content attempts to update a cookbook.

#### Scenario: Prep Cook attempts to make cookbook private

- **Given** an authenticated user with `tier: 'prep-cook'`
- **And** an existing cookbook owned by this user
- **When** calling `cookbooks.update` with `isPublic: false`
- **Then** a `TRPCError` with code `PAYMENT_REQUIRED` is thrown

### Requirement: Security of cookbook visibility enforcement

The server SHALL enforce tier-based cookbook visibility constraints on `cookbooks.create` and `cookbooks.update` regardless of client-side controls.

#### Scenario: Visibility bypass prevention

- **Given** a user with `tier: 'home-cook'`
- **When** attempting to bypass client-side limits to create private content
- **Then** the server enforces visibility constraints as defined in the requirements
