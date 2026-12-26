## Jira Issues

- [COOK-423](https://dougis.atlassian.net/browse/COOK-423)

## Why

- Problem statement: `tier` and `isAdmin` in `src/lib/auth.ts` accept values sent by the client, so a user can make themselves an admin or give themselves a paid tier.
- Why now / impact: this is a privilege escalation open to any visitor, at sign-up and through a profile update.
- Current vs desired behavior: only the server can set these fields.
- Constraints, assumptions, edge cases: `admin.setTier` writes to the database directly, so it is unaffected. Existing accounts are not changed and need a manual check.

## Scope

### In Scope

- Refuse client-supplied `tier` and `isAdmin` on Better Auth endpoints.
- Integration tests for sign-up and update-user.

### Out of Scope (non-goals)

- Changing or auditing existing accounts.
- Any other user field.

## What Changes

### New Capabilities

- None.

### Modified Capabilities

- `auth-integration` — `tier` and `isAdmin` can only be set by the server. Its main spec is at `openspec/specs/user-tiers/auth-integration.md` until TOOLS-16 moves it to `openspec/specs/auth-integration/spec.md`. Archive this change after that move.

## Risks

- A caller relies on setting these fields from the client / that call starts failing / a search found no such caller in `src/`.

## Open Questions

- None. The owner approved this fix on 2026-12-26.

## Change Control

If scope changes after approval, update `proposal.md`, `design.md`, `specs/**/*.md`, and `tasks.md` before implementation starts.
