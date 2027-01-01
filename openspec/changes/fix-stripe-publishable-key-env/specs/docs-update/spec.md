## MODIFIED Requirements

### Requirement: VITE_STRIPE_PUBLISHABLE_KEY documents intended location, not a settled fix

The production configuration guide SHALL identify `VITE_STRIPE_PUBLISHABLE_KEY`
as a required GitHub Actions repository variable and document its validation and
path to the Vite build. It SHALL state that the application does not yet consume
the key.

#### Scenario: Row states intended location, not confirmed-working status

- **Given** the "Production Secrets & Environment Variables" table
- **When** the `VITE_STRIPE_PUBLISHABLE_KEY` row is read
- **Then** it identifies a GitHub Actions repository variable passed by
  `deploy.yml` via `--build-arg` and exposed to the Vite build by the
  `Dockerfile`
- **And** it states that the key is reserved for Stripe.js checkout and not
  yet consumed by `src/`

#### Scenario: Failure notes explain the deployment prerequisite

- **Given** the publishable-key entry in "What Breaks If Wrong"
- **When** a maintainer looks up why deployment rejects a missing key
- **Then** the entry states that `deploy.yml` rejects unset or empty values
  before deployment, and that a Fly runtime secret cannot supply the value

### Requirement: Reliability — production secrets documentation reflects merged state

The system SHALL document production secret values (`APP_PRIMARY_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`) against their merged, settled state, and SHALL NOT block documentation of a variable's intended configuration on an unrelated, still-open implementation gap.

#### Scenario: Doc reflects merged state for settled values

- **Given** #632 (domain migration) has merged via PR #638
- **When** the production secrets documentation is read
- **Then** `APP_PRIMARY_URL`, `BETTER_AUTH_URL`, and `BETTER_AUTH_TRUSTED_ORIGINS` rows reflect the merged values, not any prior in-progress value

#### Scenario: Doc does not wait on unresolved implementation gaps

- **Given** a production variable has an unrelated, still-open implementation gap
- **When** the production secrets documentation is read
- **Then** the documentation records the intended storage location and references
  the open gap rather than omitting the variable
