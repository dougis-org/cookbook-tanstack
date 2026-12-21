## ADDED Requirements

### Requirement: Print image preference storage and default

The system SHALL persist a boolean `printShowImage` preference per user via the Better-Auth `additionalFields` mechanism, defaulting to `false`.

#### Scenario: New user defaults to no image

- **Given** a newly created user account
- **When** its print preferences are resolved
- **Then** `printShowImage` resolves to `false`

#### Scenario: User opts in without affecting other preferences

- **Given** a user with all print preferences at their defaults
- **When** the user sets `printShowImage` to `true` and saves
- **Then** `printShowImage` persists as `true` and every other print preference is unchanged

### Requirement: Opt-in resolution for missing or invalid image preference

The system SHALL resolve `printShowImage` to `true` only when the stored value is strictly `true`, and to `false` for missing, null, undefined, non-boolean or anonymous-session values. This is the inverse of the other boolean section preferences, which resolve to shown unless strictly `false`.

#### Scenario: Pre-migration session resolves to off

- **Given** a logged-in session whose user has no `printShowImage` field
- **When** `resolvePrintPreferences` runs
- **Then** `printShowImage` is `false`

#### Scenario: Non-boolean value resolves to off

- **Given** a session whose user has `printShowImage` set to `"true"` or `1`
- **When** `resolvePrintPreferences` runs
- **Then** `printShowImage` is `false`

#### Scenario: Other preferences keep their defaults

- **Given** a session with no print fields
- **When** `resolvePrintPreferences` runs
- **Then** the four section booleans still resolve to `true` and `printShowImage` resolves to `false`

### Requirement: Recipe image toggle in Print Preferences settings

The system SHALL show a "Recipe Image" toggle in the Print Preferences section of `/account/settings`, saved through the existing user-update path.

#### Scenario: User turns the image on and saves

- **Given** a logged-in user on `/account/settings` whose Recipe Image toggle is off
- **When** the user turns it on and clicks Save
- **Then** the save succeeds, a success indicator is shown and `printShowImage` is `true` on the session

#### Scenario: Save failure keeps the toggle state

- **Given** a logged-in user who has toggled Recipe Image
- **When** the save request fails
- **Then** an error is shown and the toggle keeps the state the user left it in

### Requirement: Print image preference applies to single-recipe and cookbook print

The system SHALL apply `printShowImage` uniformly to the single-recipe print view and the cookbook print view.

#### Scenario: Preference on prints the image in cookbook print

- **Given** a user with `printShowImage` set to `true` and a cookbook recipe that has an image
- **When** the cookbook print page is rendered in print media
- **Then** that recipe's image is present in the print DOM

#### Scenario: Preference off omits the image in single-recipe print

- **Given** a user with `printShowImage` set to `false` and a recipe that has an image
- **When** the recipe page is rendered in print media
- **Then** no image is visible in print
