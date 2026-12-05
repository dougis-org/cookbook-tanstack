---
name: tests
description: Tests for the print footer columns change
---

# Tests

Strict TDD per task: failing test first, minimal code to pass, refactor. Map each case to a task in `tasks.md` and a scenario in the specs.

## Test Cases

- [x] T1 (task 1, scenario: Single item): `footerAlignments(0)` is `[]`, `footerAlignments(1)` is `['left']`
- [x] T2 (task 1, scenarios: Two items, Three items): counts 2 and 3 give `[left, right]` and `[left, center, right]`
- [x] T3 (task 1, scenarios: Four, Five, Six items): counts 4, 5, 6 give `[l,l,r,r]`, `[l,l,c,r,r]`, `[l,l,l,r,r,r]`
- [x] T4 (task 2, scenario: Single item): default prefs render one `print-footer-item` with the category, `text-left`, and no `print-footer-node`
- [x] T5 (task 2, scenario: Two items): two footer elements render 2 items aligned left, right, with grid columns `repeat(2, 1fr)`
- [x] T6 (task 2, scenario: Three items): three footer elements render left, center, right
- [x] T7 (task 2, scenarios: Four items, Five items): four and five footer elements render the specified alignments
- [x] T8 (task 2, scenario: Six items): five footer elements plus `printFooter` render 6 columns with the `print-footer-node` last and right-aligned
- [x] T9 (task 2, scenarios: Nothing to show, Footer is print-only, Footer fields are separate columns): no row when empty; row has `hidden` and `print:grid`; footer text has no ` · `
- [x] T10 (task 3, scenarios: Footer items combined with cookbook page number, Cookbook with no footer items): cookbook route renders Servings, Category, `#N` in 3 columns and a lone `#N` in one left-aligned column; one row per recipe
- [x] T11 (task 4, scenario: Items share equal columns): in print media the footer's computed `grid-template-columns` has n tracks for n items
- [x] T12 (task 4, scenarios: Two items, Five items): in print media computed `text-align` per item matches the alignment rule
