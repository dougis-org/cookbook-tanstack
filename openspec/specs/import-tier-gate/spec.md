# import-tier-gate Specification

## Purpose

Restricts recipe import navigation and UI access to Executive Chef users, presenting an inline upgrade prompt to lower-tier users while enforcing the entitlement on the backend.

## Requirements

### Requirement: AC-3 — Inline upsell on import page for non-entitled users

The system SHALL display an inline tier-wall upsell in place of the import dropzone when a user without the `canImport` entitlement navigates to `/import/`.

#### Scenario: Sous Chef user visits /import/

- **Given** an authenticated user with tier `sous-chef`
- **When** they navigate to `/import/`
- **Then** the page renders "Import requires Executive Chef" inline (no dropzone visible)
- **And** an "Upgrade" link to `/pricing` is present

#### Scenario: Anonymous user visits /import/

- **Given** an unauthenticated user
- **When** they navigate to `/import/`
- **Then** `requireVerifiedAuth()` redirects them before the page renders

#### Scenario: Home Cook / Prep Cook user visits /import/

- **Given** an authenticated user with tier `home-cook` or `prep-cook`
- **When** they navigate to `/import/`
- **Then** the same inline upsell is shown (all tiers below `executive-chef` are blocked)

### Requirement: AC-1 — Import nav link hidden for non-entitled users

The system SHALL hide the "Import Recipe" nav link from users where `canImport` is false (all tiers below `executive-chef`, plus unauthenticated users).

#### Scenario: Sous Chef user opens the sidebar

- **Given** an authenticated user with tier `sous-chef`
- **When** they open the mobile sidebar
- **Then** the "Import Recipe" link is not present in the navigation

#### Scenario: Prep Cook or Home Cook user opens the sidebar

- **Given** an authenticated user with tier `prep-cook` or `home-cook`
- **When** they open the mobile sidebar
- **Then** the "Import Recipe" link is not present in the navigation

### Requirement: AC-2 — Import nav link visible for Executive Chef

The system SHALL show the "Import Recipe" nav link only when the user has `canImport: true` (`executive-chef` tier).

#### Scenario: Executive Chef user opens the sidebar

- **Given** an authenticated user with tier `executive-chef`
- **When** they open the mobile sidebar
- **Then** the "Import Recipe" link is present in the navigation

### Requirement: AC-4 — Full import UI for Executive Chef users

The system SHALL render the full import page (URL input, dropzone, and preview modal) for users with `canImport: true`.

#### Scenario: Executive Chef user visits /import/

- **Given** an authenticated user with tier `executive-chef`
- **When** they navigate to `/import/`
- **Then** the `ImportDropzone` is rendered without an inline tier wall
- **And** file upload and import confirm flow works as expected

### Requirement: Synchronous import nav visibility resolution

The system SHALL resolve "Import Recipe" navigation link visibility synchronously from the current session entitlements without additional network requests.

#### Scenario: Nav render latency

- **Given** any authenticated user
- **When** the Header component mounts
- **Then** the import link visibility resolves synchronously with no async calls or additional network requests

### Requirement: Backend enforcement of import tier gate

The system SHALL reject recipe import mutations on the server with a tier-wall error when the caller is not an admin and lacks the `canImport` entitlement.

#### Scenario: Sous Chef direct URL access

- **Given** an authenticated user with tier `sous-chef`
- **When** they invoke `recipes.import` or `recipes.importFromUrl`
- **Then** the backend tRPC mutation rejects the import attempt with a tier-wall error

### Requirement: Default tier fallback for import entitlement

The system SHALL default a missing session `tier` field to `home-cook` in `useTierEntitlements` so `canImport` evaluates to `false` and the inline upsell is displayed.

#### Scenario: Session tier field missing

- **Given** an authenticated user whose session object has no `tier` field
- **When** any component reads `useTierEntitlements`
- **Then** `resolveEntitlementTier` defaults to `home-cook`, `canImport` is false, and the upsell is shown
