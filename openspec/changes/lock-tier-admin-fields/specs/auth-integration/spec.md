## ADDED Requirements

### Requirement: Users cannot set their own tier or isAdmin

The system SHALL NOT accept `tier` or `isAdmin` from a client on any Better Auth endpoint. Only server-side code SHALL set them.

#### Scenario: Sign-up includes privileged fields

- **Given** a visitor without an account
- **When** they sign up with `isAdmin: true` or a `tier` in the request
- **Then** the account is created with `tier: 'home-cook'` and `isAdmin: false`

#### Scenario: Profile update includes privileged fields

- **Given** a signed-in user
- **When** they call update-user with `isAdmin: true` or a named `tier`
- **Then** the response is 400 and none of the submitted fields are saved

#### Scenario: Profile update includes empty privileged values

- **Given** a signed-in user
- **When** they call update-user with `isAdmin: false` or an empty `tier`
- **Then** their stored `tier` and `isAdmin` do not change

#### Scenario: Profile update has only preferences

- **Given** a signed-in user
- **When** they call update-user with a theme
- **Then** the theme is saved
