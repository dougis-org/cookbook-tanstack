# Tests

These checks record verification of the deployment changes already on the
branch. Shell checks use dummy values and do not deploy to Fly.

## Test Cases

- [x] T1 (task 1, scenario: Failure notes explain the deployment prerequisite):
  Parse the workflow with Python `yaml.safe_load` and run its validator under
  Bash. With the other five inputs set, run it once with the Stripe variable
  unset and once with it empty. Each run exits 1 and lists only
  `VITE_STRIPE_PUBLISHABLE_KEY`. With all six set, it exits 0.
- [x] T2 (task 1, scenario: Row states intended location, not confirmed-working status):
  Run the workflow deploy step with a stubbed `flyctl`. It receives the six
  expected `--build-arg` pairs, including the dummy Stripe publishable key.
- [x] T3 (task 1, scenario: Row states intended location, not confirmed-working status):
  Inspect the Dockerfile to verify the Stripe `ARG` and matching `ENV` are in
  the builder stage before `RUN npm run build`. This checks placement, not a
  live Docker build or Stripe.js initialization.
- [x] T4 (task 2, scenarios: Row states intended location, not confirmed-working status;
  Failure notes explain the deployment prerequisite): Verify the sample
  groups the key with the six build-time variables and that the guide
  documents repository-variable validation, build forwarding, and the
  absence of a current application consumer.
