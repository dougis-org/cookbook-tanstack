# email-templates Specification

## Purpose

Defines the React Email layout system, transactional templates for auth and tier notifications, and compilation fallback and async delivery behavior.

## Requirements

### Requirement: Reusable Email Layout & Styling System

The system SHALL render all React-based emails with a dark Slate background, cyan highlights, clean font stacks, a centralized logo, and a footer with a link to the main site.

#### Scenario: Render layout with correct color theme

- **Given** a React-based email template wrapping the base `Layout` component
- **When** compiled via `@react-email/render`
- **Then** the resulting HTML contains inline styles specifying a dark slate background (`#0f172a` or `#1e293b`), light text, and a cyan accent color (`#22d3ee` or `#06b6d4`) for call-to-action buttons

### Requirement: Specialized Tier Notification Emails

The system SHALL send a specialized, styled email notification when a user's culinary tier is modified (upgraded or downgraded) by an administrator.

#### Scenario: Trigger tier notification email on mutation

- **Given** an admin user logged in and a target user with a `home-cook` tier
- **When** the admin calls `admin.users.setTier` with `tier: "executive-chef"` for the target user
- **Then** the database is updated, content reconciliation is executed, and a `TierNotificationEmail` is sent asynchronously to the target user's email containing details of the Executive Chef tier benefits (2500 recipes, 200 cookbooks, and pricing)

### Requirement: Auth Verification and Password Reset Emails

The system SHALL send React Email templates instead of plain HTML strings for verification and password reset actions.

#### Scenario: Send verification email on sign up

- **Given** a new user registering an account
- **When** the registration process triggers the verification email callback
- **Then** the system compiles `VerificationEmail` into HTML and text using `@react-email/render` and delivers it via `sendEmail` with a valid verification link

#### Scenario: Send password reset email on request

- **Given** a user requesting a password reset
- **When** the reset flow triggers the `sendResetPassword` callback
- **Then** the system compiles `PasswordResetEmail` into HTML and text using `@react-email/render` and delivers it via `sendEmail` with the reset URL and expiration warning

### Requirement: Reliability of React Email compilation fallback

The system SHALL catch React Email compilation errors in `sendEmail`, log them, and fall back gracefully to provided text or HTML options without causing an uncaught process crash.

#### Scenario: Compilation failure handling

- **Given** a compilation failure in the `@react-email/render` engine (e.g. invalid component tree)
- **When** `sendEmail` is called with a React element
- **Then** the system catches the error, logs it to console errors, and degrades gracefully by falling back to text/html options (or rejecting cleanly if none were provided)

### Requirement: Performance of async email delivery

The system SHALL dispatch transactional email compilation and delivery asynchronously so that triggering tRPC mutations resolve without blocking on SMTP delivery.

#### Scenario: Async non-blocking delivery

- **Given** a tRPC request triggering a transactional email (e.g. tier mutation)
- **When** the action completes database writes
- **Then** the request resolves to the client immediately while email compilation and delivery run in the background
