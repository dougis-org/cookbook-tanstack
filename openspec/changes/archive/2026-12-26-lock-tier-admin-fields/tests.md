---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor.

## Test Cases

- [x] T1 (task 1, scenario: Sign-up includes privileged fields): the stored user has the default tier and is not an admin
- [x] T2 (task 1, scenario: Profile update includes privileged fields): the response is 400 and nothing is saved
- [x] T3 (task 1, scenario: Profile update has only preferences): a theme change is saved
- [x] T4 (task 1, scenario: Profile update includes empty privileged values): the stored tier and admin flag do not change
