# auth-guard-verified Specification

## Purpose

Defines the `requireVerifiedAuth()` route guard and its application to protected routes requiring both authentication and email verification (excluding `/recipes/new`, which defers verification).

## Requirements

### Requirement: `requireVerifiedAuth()` route guard (FR-1, FR-2, FR-3, NFR-2)

The system SHALL redirect unauthenticated users to `/auth/login` and redirect authenticated-but-unverified users to `/auth/verify-email?from=<path>` when accessing any route guarded by `requireVerifiedAuth()`. Authenticated verified users SHALL pass through without redirect.

#### Scenario: FR-1 — Unauthenticated user is redirected to login

- **Given** `context.session` is `null`
- **When** `requireVerifiedAuth()` runs in `beforeLoad`
- **Then** a redirect is thrown to `/auth/login` with `reason: 'auth-required'` and `from: <current path>` search params

#### Scenario: FR-2 — Authenticated unverified user is redirected to verify-email

- **Given** `context.session.user.emailVerified` is `false`
- **When** `requireVerifiedAuth()` runs in `beforeLoad`
- **Then** a redirect is thrown to `/auth/verify-email` with `from: <current path>` search param

#### Scenario: FR-3 — Authenticated verified user passes through

- **Given** `context.session.user.emailVerified` is `true`
- **When** `requireVerifiedAuth()` runs in `beforeLoad`
- **Then** no redirect is thrown and the route renders normally

#### Scenario: NFR-2 — Legacy session with undefined emailVerified passes through

- **Given** `context.session.user.emailVerified` is `undefined`
- **When** `requireVerifiedAuth()` runs in `beforeLoad`
- **Then** no redirect is thrown (treat undefined as verified; only explicit `false` gates)

### Requirement: guard applied to content-creation and tier-change routes

The system SHALL apply `requireVerifiedAuth()` as the `beforeLoad` guard on `/recipes/$recipeId/edit`, `/import`, and `/change-tier`, and SHALL enforce verification on `cookbooks.create` via `verifiedProcedure` (`/recipes/new` uses `requireAuth()` under deferred recipe verification). The `/cookbooks/` listing page is public and has no route guard.

#### Scenario: Unverified user navigates to recipe edit

- **Given** an authenticated user with `emailVerified: false`
- **When** they navigate to `/recipes/<id>/edit`
- **Then** they are redirected to `/auth/verify-email?from=/recipes/<id>/edit`

#### Scenario: Unverified user navigates to tier change

- **Given** an authenticated user with `emailVerified: false`
- **When** they navigate to `/change-tier`
- **Then** they are redirected to `/auth/verify-email?from=/change-tier`

#### Scenario: Unverified user attempts to create a cookbook via API

- **Given** an authenticated user with `emailVerified: false`
- **When** they call the `cookbooks.create` tRPC mutation
- **Then** the mutation returns a `FORBIDDEN` error with cause `email-not-verified`
