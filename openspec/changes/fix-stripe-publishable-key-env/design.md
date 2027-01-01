## Context

- GitHub Actions reads repository variables at deploy time. Fly passes build
  arguments to the Docker builder, where Vite runs before Fly runtime secrets
  are available.

## Goals / Non-Goals

- See proposal.

## Decisions

### Decision 1: Follow the existing Vite build-argument path

- Use a required GitHub Actions variable and the existing Fly `--build-arg`
  and Docker builder `ARG`/`ENV` pattern. A Fly runtime secret cannot supply a
  value during the build; silently accepting a missing value would defer the
  failure until a future client consumes it.
- Proposal element addressed: workflow validation and Docker propagation.
- Functional checks: Run the workflow validator with the key missing, empty,
  and set. Run the deploy command with a stubbed `flyctl` and check the
  forwarded arguments. Check the Docker declarations precede the Vite build.
- Non-functional check: Validation must identify missing variable names
  without printing values. Only the client-safe key enters the build.

### Decision 2: Document the configured path without implying checkout is live

- Use `.env.example` for local configuration and the CI/CD guide for production
  setup and failure behavior. Update the existing `docs-update` capability
  instead of introducing a second documentation capability.
- Proposal element addressed: environment sample, CI/CD guide, and spec delta.
- Functional check: Both documents classify the key as build-time
  configuration, and the guide describes validation, forwarding, and the
  absence of a current consumer.
- Non-functional check: Verify that examples contain no real key values.

## Risks / Trade-offs

- See proposal. Confirm the repository variable is set before merging because
  the merge triggers deployment.

## Rollback / Mitigation

- If the key is absent, configure the GitHub Actions variable and rerun the
  deploy. If the build wiring itself must be reverted, revert the config and
  documentation changes together, then verify the previous deploy path. No
  data migration is involved.

## Operational Blocking Policy

- If a required CI, security, or review check remains blocked after diagnosis
  and two fix attempts, escalate with logs to the maintainers. Do not bypass
  the failing check or merge with the repository variable unconfirmed.

## Open Questions

- See proposal.
