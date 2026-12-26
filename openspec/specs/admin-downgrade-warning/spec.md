# admin-downgrade-warning Specification

## Purpose

Defines the content-impact warning shown in the `/admin/users` tier-change confirmation modal when an admin initiates a tier downgrade, computed in memory without blocking confirmation controls.

## Requirements

### Requirement: Admin Tier Downgrade Warning

When an admin initiates a tier downgrade for a user via the admin panel, the confirmation dialog SHALL display a warning about content impact before the admin confirms the change.

#### Scenario: Downgrade confirmation shows warning

- **Given** an admin is viewing the Users table at `/admin/users`
- **When** the admin selects a lower tier for a user (detected by `TIER_RANK` decreasing)
- **Then** the confirmation modal displays a warning block containing the message: "⚠️ This will make all private recipes and cookbooks public, and hide any content over the new tier's limit. Your oldest content is preserved first."

#### Scenario: Upgrade confirmation does not show warning

- **Given** an admin is viewing the Users table at `/admin/users`
- **When** the admin selects a higher tier for a user (detected by `TIER_RANK` increasing)
- **Then** the confirmation modal does not display the downgrade warning block

#### Scenario: Same tier selection does not open modal

- **Given** an admin is viewing the Users table at `/admin/users`
- **When** the admin selects the user's current tier
- **Then** no confirmation modal is opened and no warning is displayed

### Requirement: Confirmation Buttons Remain Functional

The confirmation dialog SHALL retain functional Cancel and Confirm buttons after the warning is added.

#### Scenario: Cancel dismisses modal without mutation

- **Given** the confirmation modal is open with a downgrade warning visible
- **When** the admin clicks the Cancel button
- **Then** the modal is dismissed and no `setTier` mutation is called

#### Scenario: Confirm calls setTier with correct arguments

- **Given** the confirmation modal is open with a downgrade warning visible
- **When** the admin clicks the Confirm button
- **Then** `admin.users.setTier` is called with `{ userId: <target user ID>, tier: <selected tier> }`

### Requirement: In-memory downgrade detection without extra requests

The system SHALL detect tier downgrades from in-memory `TIER_RANK` values and render static warning copy without making additional network requests.

#### Scenario: No network overhead

- **Given** an admin is viewing the Users table at `/admin/users`
- **When** the admin selects a lower tier for a user
- **Then** the confirmation modal opens without any additional API calls beyond the existing user list query

### Requirement: Modal controls remain functional without warning block

The confirmation dialog SHALL keep Cancel and Confirm controls visible and functional even if the downgrade warning block is not rendered.

#### Scenario: Warning render failure does not block modal

- **Given** the confirmation modal is open
- **When** the warning block is not rendered
- **Then** the Cancel and Confirm buttons remain visible and functional
