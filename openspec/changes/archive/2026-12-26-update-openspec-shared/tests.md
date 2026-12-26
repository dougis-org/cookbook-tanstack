---
name: tests
description: Tests for the change
---

# Tests

These are repeatable checks on tooling files, run before and after the refresh. No application tests are added.

## Test Cases

- [x] T1 (task 1, scenario: Reinstall changes nothing): a second install leaves `git status` clean
- [x] T2 (task 1, scenario: Description contains a colon): every copied `SKILL.md` parses as YAML; `pr-reviewer` fails before the refresh and passes after
- [x] T3 (task 2, scenario: Local skill survives an install): a local skill directory is unchanged after an install
- [x] T4 (task 3, scenario: Agent files name only existing prompts): the search finds `orchestrate-ticket.prompt.md` before the edit and nothing missing after
