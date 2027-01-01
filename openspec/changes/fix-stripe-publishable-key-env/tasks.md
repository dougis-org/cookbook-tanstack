# Tasks

See the `openspec-apply-change` and `openspec-archive-change` skills for the
implementation and release workflow.

Ownership: Implementer: Devin | Reviewer(s): Doug / PR reviewers |
Required approvals: Doug approved the proposal; normal PR gates apply.

## Execution

- [x] 1. Require the repository variable and pass it to Fly; declare and
  export it in the Docker builder — verify: `actionlint`, Python
  `yaml.safe_load`, real workflow shell steps with a stubbed `flyctl`, and
  Dockerfile inspection; tests: T1–T3.
- [x] 2. Update the environment example and production documentation, and
  add the `docs-update` delta — verify: inspect the sample and run the
  documentation assertions; test: T4.

## Traceability

- Publishable-key documentation → Row states intended location, not
  confirmed-working status → tasks 1 and 2.
- Publishable-key documentation → Failure notes explain the deployment
  prerequisite → tasks 1 and 2.
- Production secrets documentation reflects merged state → Doc reflects
  merged state for settled values; Doc does not wait on unresolved
  implementation gaps → task 2 preserves the reliability requirement.

## Workflow follow-up

- Confirm the production repository variable is set before merge.
- Merge only once required CI checks and review have passed; archive the
  change and sync its spec delta after merge.
