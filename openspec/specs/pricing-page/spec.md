# pricing-page Specification

## Purpose

Define the `/pricing` route's tier comparison cards sourced from `src/lib/tier-entitlements.ts`, current-tier highlighting, page-level ad eligibility, tier descriptions, static rendering without tRPC queries, and public unauthenticated access.

## Requirements

### Requirement: Pricing page renders tier comparison table from entitlement module

The system SHALL render tier comparison cards at `/pricing` for the four non-anonymous tiers whose values are derived from `TIER_LIMITS`, `can()`, and `showUserAds` in `src/lib/tier-entitlements.ts`.

#### Scenario: All tiers visible with correct limits

- **Given** a visitor navigates to `/pricing`
- **When** the page renders
- **Then** four tier cards are visible (Home Cook, Prep Cook, Sous Chef, Executive Chef; `anonymous` is excluded) each showing the correct recipe limit, cookbook limit, private content eligibility, import eligibility, private notes eligibility, and ad status sourced from `TIER_LIMITS` and capability helpers

#### Scenario: No hardcoded limit values in component

- **Given** the `/pricing` component source code
- **When** reviewed
- **Then** no numeric recipe/cookbook limit values appear as literals; all values reference `TIER_LIMITS[tier]` or a helper function

### Requirement: Current tier highlighted for authenticated users

The system SHALL apply a visual highlight to the tier card matching `session.user.tier` when the user is logged in.

#### Scenario: Logged-in user sees their tier highlighted

- **Given** a user is logged in with tier `sous-chef`
- **When** they visit `/pricing`
- **Then** the Sous Chef tier card has a distinct highlight (e.g., border, background, or "Current plan" badge); no other card is highlighted

#### Scenario: Unauthenticated visitor sees no highlight

- **Given** no active session
- **When** `/pricing` renders
- **Then** no tier card shows a "Current plan" indicator

#### Scenario: Unknown or missing tier defaults gracefully

- **Given** a logged-in session where `user.tier` is `undefined`
- **When** `/pricing` renders
- **Then** no tier card is highlighted and the page does not throw an error

### Requirement: Ad slots shown above and below tier cards for eligible visitors

The system SHALL render `AdSlot` components above and below the tier card group when `isPageAdEligible` returns true for the visitor's session.

#### Scenario: Anonymous visitor sees ad slots

- **Given** no active session
- **When** `/pricing` renders
- **Then** an `AdSlot` is rendered above the tier card group and another below it

#### Scenario: Home Cook user sees ad slots

- **Given** a session with `user.tier = 'home-cook'`
- **When** `/pricing` renders
- **Then** both `AdSlot` components are rendered

#### Scenario: Sous Chef user sees no ad slots

- **Given** a session with `user.tier = 'sous-chef'`
- **When** `/pricing` renders
- **Then** neither `AdSlot` component is rendered

### Requirement: Tier description copy displayed per tier

The system SHALL display a 1–2 sentence description for each tier sourced from `TIER_DESCRIPTIONS` in `src/lib/tier-entitlements.ts`.

#### Scenario: Descriptions appear on tier cards

- **Given** `/pricing` renders
- **When** the tier cards are visible
- **Then** each card shows a non-empty description string

#### Scenario: `TIER_DESCRIPTIONS` covers all tiers

- **Given** the `TIER_DESCRIPTIONS` export from `tier-entitlements.ts`
- **When** iterated over all `EntitlementTier` values
- **Then** every tier key has a non-empty string value

### Requirement: Performance of pricing page data loading

The `/pricing` page SHALL render tier comparison content from static entitlement constants without issuing a server tRPC query.

#### Scenario: Pricing page loads without server tRPC call for table data

- **Given** a visitor navigates to `/pricing`
- **When** the page renders
- **Then** no tRPC query is fired for tier table content; only the session (already hydrated) is consumed

### Requirement: Public access to pricing page

The `/pricing` route SHALL be publicly accessible without requiring authentication or redirecting to login.

#### Scenario: Pricing page accessible without authentication

- **Given** no active session
- **When** a GET request is made to `/pricing`
- **Then** the page renders successfully (HTTP 200); no redirect to login

### Requirement: Reliability of pricing page with missing session tier

The `/pricing` page SHALL render without throwing an error when an authenticated user's `session.user.tier` is `null` or `undefined`.

#### Scenario: Render without crashing when session tier is null

- **Given** an authenticated session where `user.tier` is null or undefined
- **When** `/pricing` renders
- **Then** no JavaScript error is thrown; page renders with no tier highlighted
