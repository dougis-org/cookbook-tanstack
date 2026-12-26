# ad-display-policy Specification

## Purpose

Defines the centralized ad eligibility policy, page-role classification, and provider-neutral slot rendering rules across public and protected application surfaces.

## Requirements

### Requirement: Central Ad Eligibility Policy

The system SHALL determine ad display eligibility from page role, authentication state, user tier, and admin status
before rendering ad slots.

#### Scenario: Anonymous visitor sees ads on ad-enabled public page

- **Given** no active session
- **And** the current page role permits ads
- **When** the page evaluates ad eligibility
- **Then** ads are eligible to render

#### Scenario: Free logged-in user sees ads on ad-enabled page

- **Given** a logged-in user with tier `home-cook`
- **And** the user is not an admin
- **And** the current page role permits ads
- **When** the page evaluates ad eligibility
- **Then** ads are eligible to render

#### Scenario: Paid logged-in user does not see ads

- **Given** a logged-in user with tier `prep-cook`, `sous-chef`, or `executive-chef`
- **And** the current page role permits ads
- **When** the page evaluates ad eligibility
- **Then** ads are not eligible to render

#### Scenario: Admin user does not see ads

- **Given** a logged-in user with admin status
- **And** the current page role permits ads
- **When** the page evaluates ad eligibility
- **Then** ads are not eligible to render

### Requirement: Provider-Neutral Ad Slots

The system SHALL expose page-layout ad slot groundwork without requiring a live third-party ad provider.

#### Scenario: Eligible page can reserve an ad slot

- **Given** a page role that permits ads
- **And** a viewer who is ad-eligible
- **When** the layout renders
- **Then** a named ad slot or equivalent provider-neutral placeholder can render

#### Scenario: Ineligible viewer does not receive a slot

- **Given** a page role that permits ads
- **And** a viewer who is not ad-eligible
- **When** the layout renders
- **Then** no ad slot is rendered for that viewer

### Requirement: Page Layout Policy

The system SHALL distinguish page roles so ad display can be controlled without hard-coding ad decisions into each
route component. Every render branch of a public-content route MUST assign its page-eligible role explicitly,
independent of `PageLayout`'s default role, so that no branch of a public route silently falls back to a
protected-task role.

#### Scenario: Public content page allows ad policy evaluation

- **Given** an anonymous visitor on a public recipe, cookbook, or discovery page
- **When** the page layout evaluates its role
- **Then** the layout can determine whether the page supports ad slots

#### Scenario: Account and recipe task pages show ads to ad-supported users

- **Given** a signed-in, non-admin `home-cook` user on the account page or a create, import, or edit page
- **When** the page layout evaluates ad eligibility
- **Then** ads are eligible to render

#### Scenario: Recipe detail page assigns its public-content role on every render branch

- **Given** the recipe detail route (`/recipes/$recipeId`) in any of its render states — loading, not-found, or
  loaded
- **When** that render branch constructs its page layout
- **Then** the layout is given the `public-content` role explicitly, matching the recipe list page's role
  assignment, rather than relying on `PageLayout`'s default role

### Requirement: Local deterministic ad eligibility evaluation

The system SHALL compute ad eligibility locally and deterministically without making network requests to an ad provider.

#### Scenario: Ad policy is local and deterministic

- **Given** a route renders with known page role and session context
- **When** ad eligibility is evaluated
- **Then** eligibility is computed without requiring a network request to an ad provider

### Requirement: Ad suppression before slot rendering for paid and admin users

The system SHALL enforce ad suppression for paid-tier and admin users before rendering any ad slots.

#### Scenario: Paid and admin ad suppression is enforced before rendering slots

- **Given** a paid-tier user or admin user
- **When** an ad-enabled page renders
- **Then** the page does not render ad slots that could fetch third-party ad content

### Requirement: Predictable fallback for missing or unknown user tier

The system SHALL treat a logged-in non-admin user with a missing or unrecognized tier as `home-cook` when evaluating ad eligibility.

#### Scenario: Missing or unknown tier is handled predictably

- **Given** a logged-in non-admin user with a missing or unrecognized tier
- **And** the current page role permits ads
- **When** the page evaluates ad eligibility
- **Then** the viewer is treated as `home-cook` for ad eligibility

### Requirement: Reusable slot structure for ad provider integration

The system SHALL structure page-layout ad slots so third-party ad providers reuse the centralized eligibility policy and named slot positions.

#### Scenario: Future provider integration reuses existing slots

- **Given** a future implementation adds a third-party ad provider
- **When** the provider is wired into page layouts
- **Then** the provider uses the existing ad eligibility policy and named slot structure
