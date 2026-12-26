---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. T1 to T6, T19 and T20 are cases in `check-ledger.mjs --self-test`, each on a small temporary repo.

## Test Cases

- [x] T1 (task 1, scenario: A later change left a requirement alone): a requirement in a main spec or the archive with no ledger row fails the check
- [x] T2 (task 1, scenario: A later change left a requirement alone): a `kept` requirement that lost a scenario fails the check
- [x] T3 (task 1, scenario: A later change replaced a requirement): changes are ordered by the commit that archived them, not by folder date, and an undated folder is ordered correctly
- [x] T4 (task 1, scenario: A later change replaced a requirement): a requirement marked `replaced` that is still in its main spec fails the check
- [x] T5 (task 1, scenario: A change removed a requirement): a requirement marked `removed` or `not-current` that is still in its main spec fails the check, unless a later change added it again
- [x] T6 (task 1, scenario: A later change left a requirement alone): a `split`, `merged` or `restored` row whose target does not exist, or any outcome other than `kept` without evidence, fails the check
- [x] T7 (task 2, scenario: A later change left a requirement alone): on this repo, no main-spec or archived requirement lacks a row
- [x] T8 (task 3, scenario: All main specs are valid): after restructuring, no spec fails for a missing section or a delta header, and no requirement or scenario outside a `REMOVED` section is lost
- [ ] T9 (tasks 4 to 6, scenario: A later change replaced a requirement): no main spec contains a requirement whose latest archived state is replaced
- [ ] T10 (task 4, scenario: A change removed a requirement): no main spec contains a requirement whose latest archived state is removed
- [ ] T11 (tasks 5 and 6, scenario: A later change left a requirement alone): every `restored` requirement is in its target spec with its scenarios, and its evidence path exists
- [ ] T12 (task 7, scenario: All main specs are valid): `openspec validate --specs --strict` exits 0 with 0 failed
- [ ] T13 (task 7, scenario: All main specs are valid): no Purpose contains the placeholder text that `openspec archive` writes
- [ ] T14 (task 8, scenario: A pull request breaks a main spec): a temporary commit that removes one `## Purpose` fails `main-specs` and the log names the spec
- [ ] T15 (task 8, scenario: A pull request changes only Markdown): the job has no path filter or skip condition
- [ ] T16 (task 8, scenario: All main specs are valid in a pull request): `main-specs` passes on the final PR commit
- [ ] T17 (task 8, scenario: The job's permissions and install are inspected): the job has only `contents: read`, an exact CLI version, `--ignore-scripts`, and no step that runs repo code
- [ ] T18 (task 9, scenario: All main specs are valid): each active change's MODIFIED, REMOVED and RENAMED entries name a requirement in the repaired spec
- [x] T19 (task 3, scenario: All main specs are valid): a spec file outside `<capability>/spec.md` needs ledger rows, and fails the check until it is moved
- [x] T20 (tasks 4 to 7, scenario: A later change left a requirement alone): checking one batch reports that batch's problems only
