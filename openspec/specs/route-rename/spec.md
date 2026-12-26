# route-rename Specification

## Purpose

Serve the tier-change placeholder page at `/change-tier` and route all pricing page upgrade and downgrade CTA links to `/change-tier` with no remaining `/upgrade` references.

## Requirements

### Requirement: Route `/change-tier` exists and serves the tier-change page

The system SHALL serve the tier-change placeholder page at `/change-tier`, guarded by `requireVerifiedAuth()`.

#### Scenario: `/change-tier` route is navigable

- **Given** an authenticated, email-verified user visits `/change-tier`
- **When** the route resolves
- **Then** the page renders without error (placeholder "Plan changes coming soon" content)

### Requirement: All CTA links on pricing page point to `/change-tier`

The system SHALL use `/change-tier` as the destination for all Upgrade and Downgrade CTA links on the pricing page.

#### Scenario: Upgrade link points to /change-tier

- **Given** a logged-in user with tier `home-cook`
- **When** the pricing page is rendered
- **Then** all "Upgrade" links have `href="/change-tier"`

#### Scenario: Downgrade link points to /change-tier

- **Given** a logged-in user with tier `sous-chef`
- **When** the pricing page is rendered
- **Then** all "Downgrade" links have `href="/change-tier"`

### Requirement: Reliability

The system SHALL contain no broken internal `/upgrade` links after renaming the route to `/change-tier`.

#### Scenario: No broken internal links after rename

- **Given** the rename is complete
- **When** `grep -r '/upgrade' src/` is run
- **Then** zero results are returned (all internal references updated)
