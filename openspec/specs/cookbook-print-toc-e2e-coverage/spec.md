# cookbook-print-toc-e2e-coverage Specification

## Purpose

Defines end-to-end Playwright coverage verifying cookbook print TOC recipe ordering and the absence of duplicate position or page numbers within `.cookbook-toc-page`.

## Requirements

### Requirement: E2E coverage for cookbook print TOC ordering

The `src/e2e/cookbooks-print.spec.ts` test suite SHALL verify, scoped to
the `.cookbook-toc-page` region of `/cookbooks/:id/print?displayonly=1`,
that recipes appear in correct cookbook order and that no duplicate
position/page numbers (`N.` sequence index or `#N` page number) are
rendered in the TOC.

#### Scenario: TOC lists recipes in correct cookbook order

- **Given** a public cookbook with two recipes added in order (recipe1
  then recipe2, no chapters)
- **When** an unauthenticated user loads
  `/cookbooks/:id/print?displayonly=1`
- **Then** within `.cookbook-toc-page`, recipe1's name appears before
  recipe2's name in DOM order

#### Scenario: TOC does not render duplicate position numbers

- **Given** the same public cookbook and print route as above
- **When** the page has loaded
- **Then** within `.cookbook-toc-page`, no `1.`/`2.` sequence-index text
  is present and no `#1`/`#2` page-number text is present

#### Scenario: Unrelated per-section and alpha-index numbering is unaffected

- **Given** the same public cookbook and print route as above
- **When** the page has loaded
- **Then** the pre-existing test covering `.cookbook-recipe-position-label`
  footers (outside `.cookbook-toc-page`) continues to assert `#1`/`#2`
  labels are present, unchanged by this modification
