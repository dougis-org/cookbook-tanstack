## Context

- Relevant architecture / dependencies / interfaces touched: `openspec/specs/**/spec.md`, the read-only history in `openspec/changes/archive/`, `.github/workflows/openspec.yml`, and OpenSpec CLI 2.3.0. No application code.
- The 134 main specs hold 727 requirements and 1505 scenarios. The archive holds 202 changes.
- The validator stops at a missing section, so today's errors hide others. A trial that fixed only structure still left 83 of 134 specs failing: 162 SHALL or MUST findings, 42 requirements without a scenario, 11 incomplete scenarios, 10 requirements that are too long and 2 duplicate names. The trial ran on a temporary copy.

## Goals / Non-Goals

- Technical goals and non-goals beyond the proposal: every decision about a requirement is recorded and can be checked by a script. The change adds no tooling outside its own directory except the CI job.

## Decisions

### Decision 1: Current behavior decides what each spec contains

- Chosen: for each requirement, find its latest state in the archive, then confirm it against the current code or tests.
  1. Order archived changes by the commit on `main` that added their archive folder. Folder dates are not enough: 6 undated archive folders, and in 3 cases two changes touched the same spec on the same day.
  2. Apply each change's ADDED, MODIFIED, REMOVED and RENAMED entries in that order. The latest state wins.
  3. Look for replacements under another name or in another capability, including within the same change.
  4. Confirm the result in the code or tests. An older requirement is never added back when its own change or a later one replaced or removed it.
- Alternatives considered: keep whatever each file says today (keeps outdated text and lost requirements); union every archived requirement (brings back replaced behavior); derive specs from code alone (loses intent and can hide regressions).
- Proposal element addressed: ending with the current behavior spec; restoring lost requirements.
- Requirements and testability: functional, every requirement has a recorded outcome with evidence, checked by script and review. Non-functional, none.

### Decision 2: Code that disagrees with a spec is reported, not hidden

- Chosen: if the latest requirement and the code disagree and no archived change explains it, record `mismatch`, leave the requirement's meaning as it is, and list it in the PR. The owner decides whether the spec or the code is wrong before merge. A lost requirement in this state is not added back.
- Alternatives considered: rewrite the spec to match the code (could turn a bug into a requirement); fix the code (out of scope).
- Proposal element addressed: ending with the current behavior spec; no application code.
- Requirements and testability: the PR lists every `mismatch` row; the script prints the same list.

### Decision 3: One ledger row per requirement, checked by a script

- Chosen: `ledger.csv` in this change's directory, with columns `capability, requirement, source, outcome, target, scenarios_before, scenarios_after, evidence`.
  - `source` is `main`, or the archived change a lost requirement comes from.
  - `outcome` is one of `kept`, `reworded`, `split`, `merged`, `restored`, `replaced`, `removed`, `not-current`, `mismatch`.
  - `evidence` is a later archived change, or a code or test path.
  - `batches/NN.csv` holds the rows each reviewer fills in; they are deleted once merged into `ledger.csv`.
  - `check-ledger.mjs`, next to it, reads the specs at a recorded base commit, the archive and the working tree. It fails on a requirement with no row, an unexplained scenario loss, a missing target, or an outcome without evidence. `--self-test` covers its own rules, so no repo test runner picks it up.
- Alternatives considered: review the diff by eye (too large to catch a dropped scenario); a permanent script (this repair happens once).
- Proposal element addressed: before-and-after report; lost-content risk.
- Requirements and testability: functional, the script exits 0. Non-functional, it reads only local files and git.

### Decision 4: Edit main specs directly instead of through deltas

- Chosen: this change edits `openspec/specs/` in its PR. Its only delta is the new `main-spec-validation` capability.
- Alternatives considered: MODIFIED and REMOVED deltas for each capability. Archive matches deltas to requirements under `## Requirements`, which the broken specs lack.
- Proposal element addressed: restructuring every failing spec.
- Requirements and testability: `openspec validate --specs --strict` passes before merge and again after archive.

### Decision 5: Rules for rewriting text

- Chosen:
  - Each file is `# <capability> Specification`, `## Purpose`, `## Requirements`.
  - Names lose `ADDED`, `MODIFIED` and similar prefixes. A non-functional name shared by several requirements gains its subject, for example "Performance of library search".
  - SHALL or MUST is added without changing strength: a "should" becomes SHALL only when the code always does it.
  - A missing scenario is written from an existing test or the code, and the ledger names it.
  - Long requirements move detail into scenarios, or split.
  - A Purpose is one to three sentences based on the spec's final requirements.
- 4 specs are left with no requirements once `REMOVED` sections go; each is deleted only if the ledger shows nothing current belongs in it.
- Alternatives considered: add filler text to satisfy the validator. Rejected because agents would read it as fact.
- Proposal element addressed: Purpose, wording, scenario and length repairs.
- Requirements and testability: strict validation passes and the review compares reworded text with the original.

### Decision 6: Validate main specs in the existing OpenSpec workflow

- Chosen: add a `main-specs` job to `.github/workflows/openspec.yml`, which runs on every PR with no path filter. It has `contents: read` only, checks out without keeping credentials, installs `@fission-ai/openspec@2.3.0` outside the checkout with `--ignore-scripts`, and runs `openspec validate --specs --strict`.
- Alternatives considered: add this to the shared gate in `cicd-tooling`. It would cover every repo, but it fails any repo whose specs are not repaired yet and needs its own change. It can move there after both repairs merge.
- Proposal element addressed: CI check.
- Requirements and testability: a deliberately broken spec fails the job on the PR, then is reverted. Non-functional, read-only permissions and a pinned version, checked by reading the workflow.

### Decision 7: One PR, separate commits

- Chosen: commits in this order: structure and moved files, then reviewed batches of about 100 requirements, then the CI job. Each batch passes `check-ledger.mjs --batch NN` before it is merged.
- Alternatives considered: one PR per batch. Rejected because the CI job can pass only when every spec is repaired.
- Proposal element addressed: review size.
- Requirements and testability: the structure commit changes no requirement wording, shown by the script.

## Risks / Trade-offs

- See proposal for content, meaning, conflict and size risks.
- Code reading is wrong / a current requirement is dropped or an outdated one kept / each outcome needs evidence, and the review session checks every `restored`, `removed`, `replaced` and `not-current` row.
- `main` moves during the work / newer edits are overwritten / merge `main`, set the new base commit and rerun the script before review and before merge.

## Rollback / Mitigation

- Trigger and steps / data migration / verification after rollback: if the repaired specs are wrong, revert the PR. No data migration. If only the CI job misbehaves, revert its commit. `openspec validate --specs --strict` returns to its earlier result after a full revert.

## Operational Blocking Policy

- Escalation path and timeout for blocked CI, security, or required reviews: after two fix rounds, stop and ask the owner. Unresolved `mismatch` rows also block merge until the owner decides.

## Open Questions

- None.
