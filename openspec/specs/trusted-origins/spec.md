# trusted-origins Specification

## Purpose

Define environment-driven `trustedOrigins` configuration for Better Auth in `src/lib/auth.ts` so multiple deployment domains can be trusted securely without code changes.

## Requirements

### Requirement: Env-driven trusted origins for Better Auth

The system SHALL populate Better Auth's `trustedOrigins` from the `BETTER_AUTH_TRUSTED_ORIGINS` environment variable (comma-separated list of origin URLs), with an empty-array default when the variable is not set.

#### Scenario: Trusted origins populated from env var

- **Given** `BETTER_AUTH_TRUSTED_ORIGINS` is `https://recipe.dougis.com,https://cookbook-tanstack.fly.dev`
- **When** the auth instance is constructed
- **Then** `auth.options.trustedOrigins` contains both `https://recipe.dougis.com` and `https://cookbook-tanstack.fly.dev`

#### Scenario: Trusted origins empty when env var not set — secure default

- **Given** `BETTER_AUTH_TRUSTED_ORIGINS` is not set
- **When** the auth instance is constructed
- **Then** `auth.options.trustedOrigins` is `[]` — Better Auth falls back to trusting only `BETTER_AUTH_URL`

#### Scenario: Whitespace trimmed from entries

- **Given** `BETTER_AUTH_TRUSTED_ORIGINS` is `https://recipe.dougis.com , https://cookbook-tanstack.fly.dev`
- **When** the auth instance is constructed
- **Then** entries are `['https://recipe.dougis.com', 'https://cookbook-tanstack.fly.dev']` — no leading/trailing spaces

### Requirement: Better Auth configuration

The `betterAuth()` call in `src/lib/auth.ts` SHALL include a `trustedOrigins` field derived from `BETTER_AUTH_TRUSTED_ORIGINS`.

#### Scenario: Auth config includes trustedOrigins field

- **Given** `src/lib/auth.ts` is loaded
- **When** the module is inspected
- **Then** the `betterAuth()` call includes `trustedOrigins` parsed from `process.env.BETTER_AUTH_TRUSTED_ORIGINS` with trimmed non-empty entries and an empty-array default

### Requirement: Security

The system SHALL default to denying unlisted origins when `BETTER_AUTH_TRUSTED_ORIGINS` is unset or does not include the request's origin.

#### Scenario: Default is deny (empty origins) when env var absent

- **Given** `BETTER_AUTH_TRUSTED_ORIGINS` is not set in the environment
- **When** a request arrives from an origin not matching `BETTER_AUTH_URL`
- **Then** Better Auth blocks the request — the secure-by-default behavior is preserved

#### Scenario: Only explicitly listed origins are trusted

- **Given** `BETTER_AUTH_TRUSTED_ORIGINS` lists two specific origins
- **When** a request arrives from a third unlisted origin
- **Then** Better Auth blocks the request

### Requirement: Operability

Operators SHALL be able to add a new trusted domain via environment configuration without modifying or redeploying application code.

#### Scenario: Adding a new domain requires only env var change

- **Given** the application is deployed with `BETTER_AUTH_TRUSTED_ORIGINS=https://recipe.dougis.com`
- **When** a new domain `https://app.dougis.com` is added via Fly secret update + machine restart
- **Then** the new domain is trusted — no code change or redeployment of application code required

### Requirement: Reliability

Auth module initialization SHALL NOT throw when `BETTER_AUTH_TRUSTED_ORIGINS` contains a malformed entry.

#### Scenario: Malformed env var does not crash auth initialization

- **Given** `BETTER_AUTH_TRUSTED_ORIGINS` contains an entry that is not a valid URL
- **When** the auth module loads
- **Then** the module loads without throwing — Better Auth receives the raw strings (its own validation applies)
