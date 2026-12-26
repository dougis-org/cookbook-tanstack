# foundation Specification

## Purpose

Define the shared transactional email utility and how Better Auth uses it to send password reset and email verification messages.

## Requirements

### Requirement: Transactional Email Service

The system SHALL provide a centralized `sendEmail` utility that allows sending plain-text and HTML emails via SMTP.

#### Scenario: Successfully send a plain-text email

- **Given** valid `MAILTRAP_*` credentials in the environment.
- **When** the `sendEmail` utility is called with a destination address, subject, and text content.
- **Then** `nodemailer` successfully establishes a connection and delivers the message to the Mailtrap sandbox.
- **And** the function returns a successful response metadata.

#### Scenario: Handle SMTP connection failure

- **Given** invalid SMTP credentials or network unavailability.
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

The system SHALL log a clear warning or error at startup when email configuration is missing.

#### Scenario: Environment variable validation

- **Given** the server is starting up.
- **When** `MAILTRAP_HOST` is missing.
- **Then** the system logs a clear warning or error about missing email configuration.
