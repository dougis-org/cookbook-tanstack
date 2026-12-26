# route-guards Specification

## Purpose

Provide TanStack Router `beforeLoad` route guard factories (`requireTier` and `requireAdmin`) in `src/lib/auth-guard.ts` that enforce tier and administrator access from the server-issued session context.

## Requirements

### Requirement: requireTier(tier) enforces "at least this tier"

The system SHALL implement `requireTier(tier: UserTier)` as a `beforeLoad`-compatible factory that redirects users whose tier rank is below the required tier to `/account` with `reason: 'tier-limit-reached'`. It SHALL have no effect without a session, so a route that needs a signed-in user SHALL also use `requireAuth`.

#### Scenario: User with sufficient tier proceeds

- **Given** a route protected with `beforeLoad: requireTier('sous-chef')`
- **When** an authenticated user with `tier: 'executive-chef'` and `isAdmin: false` navigates to the route
- **Then** navigation proceeds; no redirect occurs

#### Scenario: User with exact matching tier proceeds

- **Given** a route protected with `beforeLoad: requireTier('prep-cook')`
- **When** an authenticated user with `tier: 'prep-cook'` and `isAdmin: false` navigates
- **Then** navigation proceeds

#### Scenario: User with insufficient tier is redirected

- **Given** a route protected with `beforeLoad: requireTier('sous-chef')`
- **When** an authenticated user with `tier: 'prep-cook'` navigates
- **Then** the user is redirected to `/account` with `reason: 'tier-limit-reached'`

#### Scenario: Unauthenticated user is not redirected by requireTier

- **Given** a route protected only with `beforeLoad: requireTier('prep-cook')`
- **When** an unauthenticated user navigates
- **Then** `requireTier` does not redirect; only `requireAuth` sends unauthenticated users to `/auth/login`

#### Scenario: Admin user bypasses tier check

- **Given** a route protected with `beforeLoad: requireTier('executive-chef')`
- **When** an authenticated user with `tier: 'home-cook'` and `isAdmin: true` navigates
- **Then** navigation proceeds

### Requirement: requireAdmin() route guard

The system SHALL provide a `requireAdmin()` function in `auth-guard.ts` that redirects non-admin users to `/account` with `reason: 'tier-limit-reached'`.

#### Scenario: Admin user proceeds

- **Given** `requireAdmin()` is used as a `beforeLoad` guard
- **When** an authenticated user with `isAdmin: true` navigates
- **Then** navigation proceeds

#### Scenario: Non-admin user is redirected

- **Given** `requireAdmin()` is used as a `beforeLoad` guard
- **When** an authenticated user with `isAdmin: false` navigates
- **Then** the user is redirected to `/account` with `reason: 'tier-limit-reached'`

### Requirement: Security

The system SHALL read tier and admin status exclusively from the server-issued `context.session.user` object rather than client-supplied request data.

#### Scenario: requireTier does not trust client-supplied tier data

- **Given** a route protected with `requireTier('sous-chef')`
- **When** any client request is made (including forged session)
- **Then** tier enforcement reads from `context.session.user.tier` (server-issued session), not from query params, headers, or request body

### Requirement: Reliability

The system SHALL treat a missing `tier` field on `context.session.user` as `'home-cook'` without throwing a runtime error.

#### Scenario: requireTier handles missing tier gracefully

- **Given** a session user with no `tier` field (pre-migration)
- **When** `requireTier('prep-cook')` evaluates the user
- **Then** the user is redirected (treated as `'home-cook'`); no runtime error is thrown
