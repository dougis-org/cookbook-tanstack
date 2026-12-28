## Issue

No ticket: no tracker is connected. The owner asked for this change to be
reviewed as part of PR #819.

## Why

- Problem statement: four files unrelated to the application are tracked in the
  repository root.
- Why now / impact: they add noise and about 5 MB to each checkout.
- Current vs desired behavior: the files are tracked; they should not be. No
  application behavior changes.
- Constraints, assumptions, edge cases: the files remain in git history.

## Scope

### In Scope

- Delete `comments.json` (bot review comments), `results.json` (test run
  report), `fix.js` (one-off patch script) and
  `espanso-debian-wayland-amd64.deb` (third-party installer).

### Out of Scope (non-goals)

- The Laravel SQL dump, which the migration scripts and the
  `legacy-data-migration` spec still use.
- Rewriting git history.

### New Capabilities

- None

### Modified Capabilities

- None

## Risks

- Risk / impact / mitigation: something depends on a deleted file. No reference
  to these files was found; type checking and the unit tests pass without them.

## Open Questions

- None

## Change Control

If scope changes after approval, update this proposal before implementation
continues.
