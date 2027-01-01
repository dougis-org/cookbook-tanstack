## Issue

[COOK-368](https://dougis.atlassian.net/browse/COOK-368), migrated from
GitHub issue [#635](https://github.com/dougis-org/cookbook-tanstack/issues/635).

## Why

- Problem statement: The Fly deploy workflow does not pass the Stripe publishable
  key to the Docker build. Fly runtime secrets are unavailable when Vite builds.
- Why now / impact: Close the deployment configuration gap before Stripe.js
  checkout ships. No code under `src/` consumes the key today, so this does not
  fix a current checkout failure.
- Current vs desired behavior: The deploy workflow already validates and
  forwards five AdSense and Analytics variables. It should also require
  `VITE_STRIPE_PUBLISHABLE_KEY` and make it available to Vite in the Docker
  builder.
- Constraints, assumptions, edge cases: Treat the publishable key as a GitHub
  Actions repository variable, not a Fly secret. Unset and empty values must
  fail validation before deployment. Server-side Stripe credentials remain
  runtime-only.

## Scope

### In Scope

- `.github/workflows/deploy.yml`: Read and validate the repository variable,
  then forward it to Fly with `--build-arg`.
- `Dockerfile`: Declare the build argument and export it in the builder stage
  before `npm run build`.
- `.env.example`: Move the publishable key alongside the build-time variables
  and update the production note to cover all six.
- `docs/standards/ci-cd.md`: Document the deploy requirement and build path
  while noting that no application code uses the key yet.

### Out of Scope (non-goals)

- Implementing Stripe.js checkout, modifying `src/`, or changing server-side
  Stripe credentials and billing behavior.
- Changing the OpenSpec gate or exempting these files from it.

### New Capabilities

- None.

### Modified Capabilities

- `docs-update` — Replace the requirement to describe #635 as an unresolved
  gap with a requirement to document the validated GitHub Actions variable
  and Docker build path, without claiming the app currently consumes the key.

## Risks

- **BREAKING (deployment configuration):** The next Fly deploy fails if the
  new repository variable is unset or empty. Confirm it is set before merging.

## Open Questions

- No unresolved scope questions. Whether the production repository variable
  is already set is an operational check before merge.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
