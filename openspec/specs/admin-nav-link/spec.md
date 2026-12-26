# admin-nav-link Specification

## Purpose

Defines conditional rendering of the Header's `/admin/users` navigation link for authenticated admin users using cached session data without replacing route-level access control.

## Requirements

### Requirement: Admin nav link visible only to admins

The system SHALL render a navigation link to `/admin/users` in the Header only when the current session user has `isAdmin: true` and the session status is `authenticated`.

#### Scenario: Admin user sees nav link

- **Given** a user with an active session where `isAdmin` is `true`
- **When** the Header renders
- **Then** a navigation link labeled "Admin" (or equivalent) pointing to `/admin/users` is visible

#### Scenario: Non-admin user does not see nav link

- **Given** a user with an active session where `isAdmin` is `false` or absent
- **When** the Header renders
- **Then** no admin navigation link is rendered

#### Scenario: Unauthenticated user does not see nav link

- **Given** no active session
- **When** the Header renders
- **Then** no admin navigation link is rendered

#### Scenario: No flicker during session load

- **Given** the session status is `loading`
- **When** the Header renders
- **Then** no admin navigation link is rendered (link only appears after `status === 'authenticated'` is confirmed)

### Requirement: Header navigation renders conditionally based on auth state

The system SHALL render the admin navigation link inside the Header's authenticated-session conditional navigation block when `isAdmin` is true.

#### Scenario: Admin link added to existing conditional render block

- **Given** the Header's existing session-conditional rendering
- **When** `isAdmin` is true and session is authenticated
- **Then** the admin link appears alongside other authenticated-user nav items

### Requirement: Route-level enforcement independent of admin nav link visibility

The system SHALL enforce admin route authorization via `requireAdmin()` in `beforeLoad` independently of whether the admin nav link is shown in the Header.

#### Scenario: Link absence is not the only protection

- **Given** the admin nav link is hidden from non-admins
- **When** a non-admin constructs the URL manually
- **Then** `requireAdmin()` in the route `beforeLoad` redirects them (link absence is UX only, not a security boundary)

### Requirement: Cached session lookup for admin nav link

The system SHALL read `isAdmin` from the cached session object in the Header without issuing an additional network request.

#### Scenario: No additional network request to determine admin status

- **Given** the session is already loaded via `useSession()`
- **When** the Header checks `isAdmin`
- **Then** no additional fetch occurs — `isAdmin` is read directly from the cached session object
