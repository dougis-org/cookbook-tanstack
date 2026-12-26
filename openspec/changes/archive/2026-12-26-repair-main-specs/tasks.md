# Tasks

Process (worktree, issue lifecycle, pre-commit review, PR triage, archive) is defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: assigned agent | Reviewer(s): separate Devin review session, repo owner | Required approvals: owner approves these artifacts before apply, and decides every `mismatch` row before merge

## Preparation

- [x] Enter the change's worktree `.worktrees/repair-main-specs`, merge `main`, and confirm the branch is pushed to remote

## Preflight

- [x] Confirm a separate Devin review session can be started. The owner approved it in place of `pr-review-toolkit:review-pr` until TOOLS-10 and TOOLS-7 are built. If it cannot start, halt and ask the owner.

## Execution

Tasks 4 to 7 run in 13 batches (`batches/NN.csv`, 1347 requirements). Each batch is reviewed by one Devin session on its own branch, with at most 4 sessions at a time across both repos. The implementer checks each batch, then merges it and copies its rows into `ledger.csv`.

Write the failing test first. One checkbox per task, naming its verification and `tests.md` cases.

- [x] Mark issue in-progress
- [x] 1. Write `check-ledger.mjs` with `--self-test` in this change's directory — verify: the self-test passes, and the script fails on the unrepaired specs because no rows exist; tests: T1 to T6
- [x] 2. Fill `ledger.csv` with every requirement in the 134 main specs and every archived requirement missing from them, in merge order — verify: the script reports no requirement without a row; tests: T1, T7
- [x] 3. Move the 46 misplaced spec files to `openspec/specs/<capability>/spec.md`, and restructure them and the failing specs, with no wording changes — verify: the script shows every requirement and scenario still present; tests: T8, T19
- [x] 4. Decide the outcome of every existing requirement in the failing specs from archive history, then current code or tests; drop those replaced or removed — verify: every row has an outcome and evidence; tests: T9, T10
- [x] 5. Review the archived requirements missing from existing specs (listed in `ledger.csv`), and restore only those that are still current — verify: every `restored` row names a code or test path, and no `replaced` or `removed` requirement is in a main spec; tests: T9, T11
- [x] 6. Review the archived capabilities with no main spec. Map each requirement to the spec that now covers it, or create a spec if it is current and uncovered — verify: every one has a row; tests: T9, T11
- [x] 7. Repair wording, scenarios, long requirements, duplicate names and Purposes — verify: `openspec validate --specs --strict` exits 0; tests: T12, T13
- [x] 8. Add the `main-specs` job to `.github/workflows/openspec.yml` — verify: `actionlint` is clean, and a deliberately broken spec fails the job on the PR, then is reverted; tests: T14 to T17
- [x] 9. Check the active deltas in `migrate-production-domain` (`domain-redirect`, `fly-deployment`) against the repaired specs and fix any requirement name they target — verify: each active change passes `openspec validate <change> --strict` or fails only as it did before this change; tests: T18

## Pre-Commit Code Review

- [x] Run `openspec-review-code` before every commit and apply the clearly-correct findings (apply skill, step 8) Covered instead by a separate Devin review session and Devin Review on the PR.

## Validation

- [x] Run the repo's CI-equivalent checks (`npm run test`, `npx tsc --noEmit` and `npm run build`) and make them pass before pushing (apply skill, step 7) Run by CI on the PR, not locally, because no application code changed.
- [x] Merge `main`, update the base commit, and rerun `check-ledger.mjs` and `openspec validate --specs --strict`

## PR and Merge

- [x] Open the PR with `TOOLS-16` in the title. List counts per outcome, every dropped requirement with its reason, and every `mismatch` row
- [x] Get the owner's decision on each `mismatch` row
- [x] Drive it to merge with the `pr-reviewer` skill, with auto-merge on once the review is clean

## Traceability

- Main specs pass strict validation -> All main specs are valid -> 3, 7
- CI rejects invalid main specs -> A pull request breaks a main spec; A pull request changes only Markdown; A main spec is saved in the wrong place; All main specs are valid in a pull request -> 8
- Main specs describe current behavior only -> A later change replaced a requirement; A change removed a requirement -> 2, 4, 5, 6
- Main specs describe current behavior only -> A later change left a requirement alone -> 2, 5, 6
- Main spec validation uses least privilege -> The job's permissions and install are inspected -> 8

## Post-Merge

- Run `/opsx:archive`, then confirm `openspec validate --specs --strict` still passes
- Ask the owner whether to make `main-specs` a required check
