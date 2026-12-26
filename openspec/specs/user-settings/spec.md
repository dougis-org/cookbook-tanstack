# user-settings Specification

## Purpose

Define user preference editing within the consolidated `/account` page (`src/components/account/PreferencesSection.tsx`), including persistence via Better Auth's `updateUser`, immediate session reflection, protection of unsaved edits during session refresh, and in-place error recovery.

## Requirements

### Requirement: Preferences are edited within the consolidated `/account` page, not a separate route

The system SHALL render the theme and print-preference controls as a
Preferences section within the consolidated `/account` route (see the
`account-page` capability), rather than as a standalone page at
`/account/settings`. The former standalone route SHALL redirect to
`/account` instead of rendering the form (see the `auth-route-guards`
capability).

#### Scenario: Logged-in user views their current theme preference

- **Given** a logged-in user whose session has `user.theme` set to
  `'dark-greens'`
- **When** the user navigates to `/account`
- **Then** the Preferences section renders with `'dark-greens'` shown as the
  currently selected theme

#### Scenario: Logged-out user is redirected away from account

- **Given** no active session
- **When** a request is made to `/account` (or the legacy `/account/settings`
  URL)
- **Then** the `requireAuth()` guard redirects the request, identical to the
  existing behavior on `/account`

### Requirement: Saving a preference calls Better-Auth's `updateUser` directly

The system SHALL save preference changes by calling `authClient.updateUser`
with the changed field(s); no new tRPC mutation SHALL be introduced for
preference writes.

#### Scenario: Selecting a new theme and saving persists it via updateUser

- **Given** the Preferences section is open with theme `'dark'` selected
- **When** the user selects `'light-warm'` and submits the save action
- **Then** `authClient.updateUser({ theme: 'light-warm' })` is called
- **And** on success, the section shows a saved/success state

#### Scenario: Save failure shows an explicit error without discarding the selection

- **Given** the Preferences section is open and the user has selected
  `'light-warm'`
- **When** the save action is submitted and `updateUser` rejects (network or
  validation error)
- **Then** an inline error message is shown
- **And** `'light-warm'` remains the selected value in the section (not
  silently reverted to the last-saved value)

### Requirement: Saved preferences reflect immediately without waiting on session cache expiry

The system SHALL reflect a successfully saved preference in the current
session state immediately, without requiring the 5-minute `cookieCache`
window to elapse.

#### Scenario: Session-consuming components see the new theme right after save

- **Given** the Preferences section just successfully saved
  `theme: 'light-warm'`
- **When** any component reading `useAuth()`/`useSession()` re-renders after
  the save resolves
- **Then** `session.user.theme` reflects `'light-warm'`, not the prior value

### Requirement: An in-progress, unsaved edit is not overwritten by an async session refresh

The system SHALL protect a user's locally edited (but not yet saved) theme
or print-preference selection from being overwritten if the underlying
session object refreshes in the background before the user saves.

#### Scenario: Background session refresh during an in-progress edit

- **Given** the user has changed the theme selection in the Preferences
  section but has not yet clicked save
- **When** the session object refreshes in the background (e.g. a routine
  session re-fetch)
- **Then** the user's in-progress, unsaved selection remains displayed and
  is not reverted to the value from the refreshed session

### Requirement: Reliability

The Preferences section SHALL allow the user to retry a failed preference save in place without reloading the page.

#### Scenario: Save-error recovery does not require a page reload

- **Given** a save attempt has failed and the error state is shown
- **When** the user re-submits the save action without changing the selection
- **Then** the request is retried and, on success, the success state replaces the error state without a full page reload
