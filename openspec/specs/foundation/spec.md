# foundation Specification

## Purpose

Define the shared transactional email utility and how Better Auth uses it to send password reset and email verification messages.

## Requirements

### Requirement: Transactional Email Service

The system SHALL provide a centralized `sendEmail` utility that sends plain-text, HTML and React emails through the Mailtrap API.

#### Scenario: Successfully send a plain-text email

- **Given** a valid `MAILTRAP_API_TOKEN` in the environment.
- **When** the `sendEmail` utility is called with a destination address, subject, and text content.
- **Then** the message is sent through the Mailtrap API transport, to the test inbox when `MAILTRAP_INBOX_ID` is set.
- **And** the function returns a successful response metadata.

#### Scenario: Handle Mailtrap failure

- **Given** an invalid API token or network unavailability.
- **When** the `sendEmail` utility is called.
- **Then** the utility throws or returns an error indicating the failure.

### Requirement: BetterAuth Email Hooks

The system SHALL trigger the configured `sendEmail` utility during password reset and email verification events initiated by BetterAuth.

#### Scenario: BetterAuth triggers password reset email

- **Given** a user requests a password reset via the `authClient`.
- **When** BetterAuth generates a reset token and URL.
- **Then** the `sendResetPassword` hook fires.
- **And** it calls the foundational `sendEmail` utility with the reset URL.
- **And** the email arrives in the Mailtrap inbox.

#### Scenario: BetterAuth triggers email verification

- **Given** a new user registers an account.
- **When** BetterAuth generates a verification token.
- **Then** the `sendVerificationEmail` hook fires.
- **And** it calls the foundational `sendEmail` utility with the verification URL.

### Requirement: Security

The system SHALL read email credentials from environment variables and SHALL NOT hardcode them.

#### Scenario: Credentials are not hardcoded

- **Given** the source code is reviewed.
- **When** checking `src/lib/mail.ts` and `src/lib/auth.ts`.
- **Then** no SMTP passwords or API keys are found as literal strings.
- **And** all sensitive values are retrieved via `process.env`.

### Requirement: Performance

The system SHALL NOT wait for email delivery before it responds to an authentication request.

#### Scenario: Auth response time remains low

- **Given** a user is registering an account.
- **When** the verification email is triggered.
- **Then** the HTTP response from the registration API is returned within 500ms (on local/staging), regardless of SMTP latency.

### Requirement: Reliability

The system SHALL log a clear warning and reject the send when an email is sent without email configuration.

#### Scenario: Environment variable validation

- **Given** `MAILTRAP_API_TOKEN` is missing.
- **When** the server tries to send an email.
- **Then** the system logs a warning that names the missing setting, and the send fails with the same message.
