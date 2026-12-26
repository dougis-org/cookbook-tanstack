## Context

- Relevant architecture / dependencies / interfaces touched: the `.github/openspec-shared` submodule, the skill, prompt, command and workflow copies for each agent, `openspec/config.yaml`, `openspec/schemas/`, `scripts/init-change.sh` and `.github/agents/`. PR #803 already contains an earlier refresh.

## Goals / Non-Goals

- Technical goals and non-goals beyond the proposal: no hand edits to copied files.

## Decisions

### Decision 1: Refresh with the install script

- Chosen: move the submodule to the `openspec-shared` commit that includes [openspec-shared #29](https://github.com/dougis-org/openspec-shared/pull/29), then run its update script. Alternative: patch the copied `pr-reviewer` files by hand, which the next install could overwrite.
- Proposal element addressed: update the submodule and copies; pick up the description fix.
- Requirements and testability: functional, running the script again changes nothing and all skill metadata parses.

### Decision 2: Commit the install manifest

- Chosen: commit `openspec/.openspec-shared-manifest`, so later installs know which entries they own. Without it, a renamed shared skill leaves its old copy behind.
- Proposal element addressed: installs keep files they did not create.
- Requirements and testability: functional, a local skill survives a test install.

### Decision 3: Remove only the dead prompt references

- Chosen: remove the mentions of `orchestrate-ticket.prompt.md`, and of its deleted test and test data files, from `ticket-orchestrator.agent.md` and `includes/human-checkpoint-protocol.md`. Alternative: delete the ticket agents, which is a wider decision than this PR.
- Proposal element addressed: remove references to the deleted ticket prompts.
- Requirements and testability: functional, every prompt named under `.github/agents/` exists.

## Risks / Trade-offs

- A refresh overwrites a local edit / repo-specific instructions are lost / review the full diff against `main` before pushing.

## Rollback / Mitigation

- Revert the PR. This restores the old submodule commit and copies. No data migration. Verify that `openspec validate` still runs.

## Operational Blocking Policy

- After two fix rounds on a blocked check or review, stop and ask the owner.

## Open Questions

- None.
