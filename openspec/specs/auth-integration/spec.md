# auth-integration Specification

## Purpose

Defines Better-Auth server and client integration for the server-only `tier` and `isAdmin` fields, email sign-up, sign-in and sign-out, session caching, preservation of core auth configuration, and resilient session retrieval.

## Requirements

### Requirement: tier and isAdmin fields in Better-Auth config

The system SHALL declare `tier` (type: string, default: `'home-cook'`) and `isAdmin` (type: boolean, default: `false`) as `additionalFields` in the Better-Auth configuration.

#### Scenario: New user signup sets default tier

- **Given** a new user registers via email/password
- **When** the registration completes
- **Then** the `user` MongoDB document contains `tier: 'home-cook'` and `isAdmin: false`

#### Scenario: additionalFields are present in session

- **Given** an authenticated user with a valid session
- **When** `auth.api.getSession()` is called
- **Then** the returned user object contains `tier` and `isAdmin` fields with correct types

### Requirement: tier and isAdmin exposed in auth client

The system SHALL declare `tier` and `isAdmin` in the auth client configuration so that `useSession()` returns them with correct TypeScript types on the frontend.

#### Scenario: useSession returns typed tier field

- **Given** an authenticated user with a session cookie
- **When** `useSession()` is called in a React component
- **Then** `session.user.tier` is typed as `UserTier` (or `string`) and not `undefined | unknown`

#### Scenario: useSession returns typed isAdmin field

- **Given** an authenticated user with a session cookie
- **When** `useSession()` is called in a React component
- **Then** `session.user.isAdmin` is typed as `boolean` and not `undefined | unknown`

### Requirement: Better-Auth config in src/lib/auth.ts

The system SHALL preserve all existing configuration (emailAndPassword, session, username plugin, tanstackStartCookies plugin) while adding the `user.additionalFields` block.

#### Scenario: Existing auth behaviour is unchanged

- **Given** the modified auth config
- **When** a user signs in with email and password
- **Then** authentication succeeds and the existing session fields (email, name, username, etc.) remain unchanged

### Requirement: Graceful session retrieval when tier or isAdmin fields are absent

The system SHALL return the session without crashing when a MongoDB user document has no `tier` or `isAdmin` field.

#### Scenario: Missing additionalFields do not crash session retrieval

- **Given** a user document in MongoDB that has no `tier` or `isAdmin` field (pre-migration)
- **When** `auth.api.getSession()` is called for that user
- **Then** the session is returned successfully; `tier` may be `undefined` or the default value depending on Better-Auth behaviour (no crash)

### Requirement: Users can sign up with email, password and username

The system SHALL let a visitor register with an email, a password and a username, and SHALL reject an email that is already registered.

#### Scenario: Successful sign-up

- **Given** no account uses the submitted email
- **When** a visitor submits the sign-up form with a valid email, password and username
- **Then** the account is created and the page asks them to check their email for a verification link

#### Scenario: Duplicate email rejected

- **Given** an account already uses the submitted email
- **When** a visitor submits the sign-up form with that email
- **Then** the form shows an error and no second account is created

### Requirement: Users can sign in with email and password

The system SHALL let a registered user sign in with their email and password.

#### Scenario: Successful sign-in

- **Given** a registered user
- **When** they submit the sign-in form with correct credentials
- **Then** a session is created and they leave the sign-in page (see `login-redirect` for the destination)

#### Scenario: Wrong password rejected

- **Given** a registered user
- **When** they submit the sign-in form with an incorrect password
- **Then** the form shows an error and no session is created

### Requirement: Users can sign out

The system SHALL let a signed-in user end their session.

#### Scenario: Successful sign-out

- **Given** a signed-in user
- **When** they choose Logout
- **Then** they are signed out and redirected to `/auth/login`

#### Scenario: Protected route after sign-out

- **Given** a user who has just signed out
- **When** they open a protected route in the same browser
- **Then** they are redirected to `/auth/login`

### Requirement: Session data is cached in a cookie for 5 minutes

The system SHALL cache session data in a cookie for up to 5 minutes and SHALL read the session from the database when that cookie is missing or expired.

#### Scenario: Session persists across a page reload

- **Given** a signed-in user
- **When** they reload the page
- **Then** they are still signed in

#### Scenario: Cache cookie is missing

- **Given** a signed-in user whose browser has the session token cookie but not the cache cookie
- **When** they open a protected route
- **Then** they are still signed in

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
