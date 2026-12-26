# stripe-sdk-setup Specification

## Purpose

Defines the lazily initialized server-side Stripe SDK singleton in `src/lib/stripe.ts`, its fail-fast error handling when `STRIPE_SECRET_KEY` is missing, and the documented Stripe environment variables in `.env.example`.

## Requirements

### Requirement: Stripe SDK must be installed and accessible

The system SHALL provide a server-side Stripe client singleton that is lazily initialized and throws a clear error if the secret key is missing.

#### Scenario: Happy path — Stripe client is created on first use

- **Given** `STRIPE_SECRET_KEY` environment variable is set to a valid test key
- **When** server code calls `getStripe()` from `src/lib/stripe.ts`
- **Then** a Stripe client instance is returned, configured with the secret key and pinned API version

#### Scenario: Error case — Missing secret key throws clear error

- **Given** `STRIPE_SECRET_KEY` is not set in the environment
- **When** server code calls `getStripe()`
- **Then** an Error is thrown with message containing `"STRIPE_SECRET_KEY env var not set."`

#### Scenario: Singleton caches the client instance

- **Given** `STRIPE_SECRET_KEY` is set and a Stripe client has been created via `getStripe()`
- **When** `getStripe()` is called a second time
- **Then** the same client instance is returned (no re-initialization)

### Requirement: Environment variables are documented

The system SHALL document all Stripe-related environment variables in `.env.example` with clear descriptions.

#### Scenario: All 9 Stripe env vars are present in `.env.example`

- **Given** `.env.example` is reviewed
- **When** searching for Stripe-related variables
- **Then** all 9 vars are present: `STRIPE_SECRET_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PREP_COOK_MONTHLY`, `STRIPE_PRICE_PREP_COOK_ANNUAL`, `STRIPE_PRICE_SOUS_CHEF_MONTHLY`, `STRIPE_PRICE_SOUS_CHEF_ANNUAL`, `STRIPE_PRICE_EXEC_CHEF_MONTHLY`, and `STRIPE_PRICE_EXEC_CHEF_ANNUAL`

#### Scenario: Environment variables have clear, actionable comments

- **Given** `.env.example` is read
- **When** a developer reads the Stripe section
- **Then** comments explain which key is server-side only, which key is safe for the client, how to obtain the webhook secret via Stripe CLI, and what the price IDs are used for

### Requirement: Reliability — Missing configuration produces immediate feedback

Calling `getStripe()` without `STRIPE_SECRET_KEY` configured SHALL fail immediately with an actionable error message naming the missing environment variable.

#### Scenario: Clear error message on missing env var

- **Given** `STRIPE_SECRET_KEY` is not set
- **When** `getStripe()` is called
- **Then** the thrown error message is actionable and includes `STRIPE_SECRET_KEY`

#### Scenario: No silent failures

- **Given** server code calls a Stripe operation without env vars set
- **When** the operation executes
- **Then** an error is thrown immediately (not a silent no-op or timeout)
