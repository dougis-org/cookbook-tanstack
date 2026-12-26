## GitHub Issues

<!-- Not GitHub-issue-driven. Tracked in Jira. -->

- [TOOLS-17](https://dougis.atlassian.net/browse/TOOLS-17)

## Why

- Problem statement: this repo's copies of the shared OpenSpec skills, prompts, schema and templates are behind `openspec-shared`, and earlier installs deleted local files.
- Why now / impact: agents follow outdated instructions. The PR has no OpenSpec change, which is what fails the gate.
- Current vs desired behavior: the copies match `openspec-shared`, and later installs keep local files.
- Constraints, assumptions, edge cases: PR #803 already contains the refreshed copies. The new `pr-reviewer` skill has an unquoted colon in its description, which is invalid YAML, so agents may fail to load it. That must be fixed in `openspec-shared` first, then copied here.

## Scope

### In Scope

- Update the `openspec-shared` submodule and its copied files.
- Pick up the `pr-reviewer` description fix from `openspec-shared`.
- Restore the `openspec` and `openspec-sync-specs` skills that earlier installs deleted.
- Remove the old ticket prompts.
- Remove references to the deleted ticket prompts from `.github/agents/`.

### Out of Scope (non-goals)

- Application code.
- Other review findings about the shared issue-tracker skill. They belong in `openspec-shared`.

## What Changes

### New Capabilities

- `openspec-shared-tooling` — copied OpenSpec files match the pinned `openspec-shared` version, every copied skill has valid metadata, and installs keep files they did not create.

### Modified Capabilities

- None.

## Risks

- A refresh overwrites a local edit / repo-specific instructions are lost / the install manifest lists which files it owns, and the diff is reviewed.

## Open Questions

- None. No unresolved ambiguity remains.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
