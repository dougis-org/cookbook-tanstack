# use-tier-entitlements Specification

## Purpose

Define the `useTierEntitlements` React hook in `src/hooks/useTierEntitlements.ts` that derives tier capability flags and content limits from the active auth session for client-side UI affordances.

## Requirements

### Requirement: useTierEntitlements hook

The system SHALL provide a `useTierEntitlements()` hook that returns pre-computed tier capability flags and limits derived from the current session.

#### Scenario: Authenticated user gets correct entitlements

- **Given** a user is logged in with tier `'prep-cook'`
- **When** a component calls `useTierEntitlements()`
- **Then** it returns `{ tier: 'prep-cook', canCreatePrivate: false, canImport: false, recipeLimit: 100, cookbookLimit: 10 }`

#### Scenario: sous-chef user gets elevated entitlements

- **Given** a user is logged in with tier `'sous-chef'`
- **When** a component calls `useTierEntitlements()`
- **Then** `canCreatePrivate` is `true`, `canUsePrivateRecipeNotes` is `true`, `canImport` is `false`, `recipeLimit` is `500`, `cookbookLimit` is `25`

#### Scenario: Null session returns home-cook fallback

- **Given** a user is not yet authenticated (session is null or pending)
- **When** a component calls `useTierEntitlements()`
- **Then** it returns entitlements equivalent to `'home-cook'` tier (most-restrictive non-anonymous default)

#### Scenario: Admin user tier is respected as-is

- **Given** a user is logged in as admin with tier `'executive-chef'`
- **When** a component calls `useTierEntitlements()`
- **Then** the hook returns entitlements for `'executive-chef'` — admin bypass is handled server-side only

### Requirement: Reliability

`useTierEntitlements` SHALL fail with a clear error when called outside `AuthProvider` by inheriting the `useAuth()` context guard.

#### Scenario: Hook is safe to call outside AuthProvider during tests

- **Given** a test renders a component using `useTierEntitlements()` without wrapping in `AuthProvider`
- **When** the component mounts
- **Then** an error is thrown with a clear message (inherits from `useAuth()` context guard)
