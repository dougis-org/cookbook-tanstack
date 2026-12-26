# library-sharing Specification

## Purpose

Defines the account-page "Sharing & Collaboration" UI for managing library shares and viewing collaborations, along with excluding shared content from recipient tier quota counts.

## Requirements

### Requirement: Managing-shares gating by tier and received-share state

The system SHALL show the "I share" list and its invite control only to an
Executive Chef user. A non-Executive-Chef user SHALL see the "shared with me"
and "my collaborations" lists whenever either is non-empty, and SHALL see an
upgrade affordance in place of the entire section only when both are empty.

#### Scenario: Executive Chef sees the full section

- **Given** an authenticated Executive Chef user
- **When** the user opens the "Sharing & Collaboration" section of the account page
- **Then** the "I share" list and invite control are shown
- **And** the "shared with me" and "my collaborations" lists are shown, each with
  their own empty state if empty

#### Scenario: Non-Executive-Chef user with received shares sees everything but the invite affordance

- **Given** an authenticated non-Executive-Chef user who has at least one library
  shared with them or holds at least one cookbook collaboration
- **When** the user opens the "Sharing & Collaboration" section of the account page
- **Then** the "shared with me" and/or "my collaborations" lists are shown
- **And** the "I share" list and invite control are not rendered

#### Scenario: Non-Executive-Chef user with nothing shared sees an upgrade affordance

- **Given** an authenticated non-Executive-Chef user with no received library shares
  and no cookbook collaborations
- **When** the user opens the account page
- **Then** the "Sharing & Collaboration" section renders an upgrade affordance in
  place of all three lists
- **And** the upgrade affordance's container element uses an adblock-safe
  classname prefix (`.up-*`), never `.promo-*`, `.ad-*`, or `.sponsor-*`

### Requirement: Invite flow uses single-field search, no role selection

The system SHALL let an Executive Chef invite a recipient by searching for them
by name or email via `users.search`, selecting a result, and confirming — with
no role selection, since a library share grants one fixed level of read access.

#### Scenario: Searching invokes the existing user-search procedure

- **Given** an Executive Chef user has the invite control focused
- **When** the user types at least two characters
- **Then** `users.search` is invoked with the typed (debounced) query
- **And** matching users are listed by name and email

#### Scenario: Selecting a result creates a grant

- **Given** search results are displayed and the user selects one
- **When** the user confirms the invite
- **Then** `sharing.shareLibrary` is called with the selected recipient's id
- **And** on success the "I share" list includes the new grant without a full
  page reload

#### Scenario: A failed invite surfaces an error and reverts the pending row

- **Given** an invite mutation is in flight
- **When** the mutation fails (e.g. duplicate grant, network error)
- **Then** an inline error message is shown with `role="alert"`
- **And** the optimistic pending row is removed from the "I share" list

#### Scenario: Scope-warning copy is present

- **Given** an Executive Chef user viewing the invite control
- **When** the control is rendered
- **Then** visible copy states that the grant covers the user's entire library,
  including private content created in the future

### Requirement: Revoke flow updates the owner's list immediately on success

The system SHALL let an Executive Chef revoke any grant they have made from the
"I share" list, removing it from the list and restoring it with an error alert
if the revocation fails.

#### Scenario: Revoking a grant removes it from the list

- **Given** an Executive Chef user with at least one active grant displayed
- **When** the user activates the revoke control for that grant
- **Then** `sharing.revokeLibraryShare` is called with that grant's id
- **And** the grant no longer appears in the "I share" list

#### Scenario: A failed revoke surfaces an error and restores the grant

- **Given** a revoke mutation is in flight
- **When** the mutation fails
- **Then** an inline error message is shown with `role="alert"`
- **And** the grant is restored to the "I share" list at its original position

### Requirement: Quota displays exclude shared content

The system SHALL compute tier quota usage from content the user owns, excluding content visible to them through a library share.

#### Scenario: Shared recipes do not count toward the recipient's limit

- **Given** Recipient's tier is `home-cook` with a limit of 10 recipes
- **And** Recipient owns 3 recipes
- **And** Owner has shared a library containing 50 private recipes with Recipient
- **When** Recipient's quota usage is displayed or evaluated
- **Then** the usage reported is 3 of 10
- **And** Recipient can still create additional recipes up to the limit

### Requirement: Accessibility / design-system compliance

The system SHALL style the "Sharing & Collaboration" section using semantic theme tokens so it renders legibly across all supported themes with no hard-coded hex colors.

#### Scenario: Section renders legibly across all themes with no hard-coded colors

- **Given** the "Sharing & Collaboration" section is rendered
- **When** the active theme is `dark`, `dark-greens`, `light-cool`, or `light-warm`
- **Then** all text and controls remain legible and no CSS declaration in the
  component uses a hard-coded theme-able hex value
