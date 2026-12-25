## Issue

- TOOLS-16 (Jira, dougis.atlassian.net)

## Why

- Problem statement: 114 of 134 main specs fail `openspec validate --specs --strict`. 86 of them are change deltas copied into `openspec/specs/` unmerged, with `## ADDED Requirements` or `## MODIFIED Requirements` where a main spec needs `## Purpose` and `## Requirements`.
- Why now / impact: OpenSpec does not read requirements outside `## Requirements`, so agents that list or show these specs miss them, and archiving a later MODIFIED or REMOVED delta against them cannot match its target. The PR gate (TOOLS-14) validates changes, not main specs, so it does not catch this.
- Current vs desired behavior: today the failures go unnoticed. No workflow validates main specs today. Afterwards all 134 specs pass, and a PR that breaks one fails CI.
- Constraints, assumptions, edge cases:
  - Failure groups overlap: 96 specs lack a Purpose, 7 lack a Requirements section, 4 have a placeholder Purpose, 3 have very long requirement text; 2 have requirements outside `## Requirements` and 2 have requirements without SHALL or MUST.
  - Non-functional requirements sit in their own sections and often share names such as "Performance"; names must be unique once they move under `## Requirements`.
  - `user-settings` still lists two settings-page requirements that `2026-08-20-consolidate-account-page` removed, and holds two duplicated requirements.
  - Archived changes are the historical record and stay unchanged.

## Scope

### In Scope

- Rewrite every failing main spec to the `## Purpose` and `## Requirements` structure, keeping its requirements and scenarios.
- Drop `ADDED`, `MODIFIED` and similar prefixes from requirement names.
- Move non-functional requirements under `## Requirements` with unique names.
- Write a Purpose for each spec that lacks one, based only on that spec's requirements.
- Fix missing SHALL or MUST wording, missing or incomplete scenarios, and very long requirements without changing what they require.
- Delete `REMOVED` sections, and any requirement an archived change removed. Where two versions of a requirement exist, keep the one from the latest archived change.
- Delete `## Traceability` sections and "this document details changes" notes, which belong to the change, not the main spec.
- Add a CI check that runs `openspec validate --specs --strict` on every PR, including Markdown-only PRs, with the CLI pinned to an exact version.
- Report requirement and scenario counts before and after for each spec, with a reason for each one dropped or merged.

### Out of Scope (non-goals)

- Application code.
- Files under `openspec/changes/archive/`.
- Checking whether each existing requirement still matches the code.
- Merging or renaming capabilities.
- Changing the shared PR gate.

## What Changes

### New Capabilities

- `main-spec-validation` — every main spec passes strict validation, and CI fails a PR that breaks one.

### Modified Capabilities

- None. The repair changes the structure of existing specs, not what they require.

## Risks

- Lost content / a requirement or scenario disappears in the rewrite / a script compares every requirement and scenario before and after, and each difference needs a recorded reason.
- Changed meaning / rewording or splitting alters a requirement / the agent review compares each reworded requirement with its original.
- Conflicts / other work edits the same files: `migrate-production-domain` has an active delta for `fly-deployment`, and cookbook-tanstack#803 is open / merge from `main` before review and recheck the active deltas against the renamed requirements.
- Review size / the PR touches about 114 files / separate commits for mechanical restructuring, written text and CI.

## Open Questions

- Should this work also restore requirements that earlier archives overwrote? Up to 53 requirements across 15 specs appear in an archived change, were never removed under the same name, and are missing from the main spec. Examples: `recipe-soft-delete` and `recipe-filter-layer-ui`. Some may be renames. A further 20 capabilities in archived changes have no main spec at that path. Recommendation: yes, in a second PR under TOOLS-16, restoring only requirements the current code still meets. (needed from: Doug, blocker for apply: no)

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
