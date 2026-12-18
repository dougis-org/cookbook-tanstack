---
name: tests
description: Tests for the change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor.

## Test Cases

- [ ] T1 (task 1, scenario: Narrow viewport stacks): header row has `flex-col` and `gap-3` by default
- [ ] T2 (task 1, scenario: Wide viewport side by side): header row has `lg:flex-row`, `lg:items-start` and `lg:justify-between`
- [ ] T3 (task 1, scenario: Padding changes with layout): content container has `p-4` and `lg:p-8`
- [ ] T4 (task 2, scenario: 320px viewport): the actions div in the recipe route has `flex-wrap`
- [ ] T5 (task 3, scenario: 320px viewport): manual check at 320px and 375px shows no clipped buttons
- [ ] T6 (task 3, scenario: Print hides actions): the actions wrapper keeps `print:hidden`, the title wrapper keeps its print classes, and the existing print tests pass
