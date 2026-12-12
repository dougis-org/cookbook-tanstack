# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: Claude (apply) | Reviewer(s): dougis | Required approvals: 1 (per repo branch rules)

Dependency: apply only after #760-#765 (and #766 if shipped) are merged to the default branch; rebase first and re-read their real file names.

## Preparation

- [x] Enter the change's worktree `.worktrees/pwa-e2e-docs` (create from `origin/main` if missing) and confirm the branch is pushed to remote
- [x] Confirm sibling PWA changes are merged and note actual paths for manifest, `sw.js`, `offline.html`, icons, registration module, theme-color map

## Preflight

- [x] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

- [x] Mark issue #767 in-progress (apply skill, "Issue lifecycle")
- [x] 1. Add failing check, then configure `playwright.config.ts` with `serviceWorkers: 'block'` for the general project and a PWA-only project (Decision 1) — verify: `npx playwright test --list` shows `pwa.spec.ts` only in the PWA project; tests: T1, T2
- [x] 2. Write `src/e2e/pwa.spec.ts` manifest/icons/head-tag tests first (red against missing pieces, then green) — verify: `npx playwright test --project=chromium-pwa -g "manifest|icons|head"`; tests: T3, T4, T5
- [x] 3. Add SW registration, offline fallback and Cache Storage tests against a production build — verify: `npm run build` then Playwright PWA project green, repeated 3x without flake; tests: T6, T7, T8
- [x] 4. Add `lighthouse:pwa` npm script and optional non-blocking workflow job per `docs/standards/ci-cd.md` — verify: script runs locally; workflow YAML has `continue-on-error: true`; tests: T9
- [x] 5. Write `docs/pwa.md` with all required sections and the manual checklist — verify: section/file-map review against real paths; tests: T10, T11
- [x] 6. Link from `README.md`, `CLAUDE.md` Architecture section and `docs/README.md`; run markdown fix/lint — verify: links resolve, lint clean; tests: T12
- [x] 7. Run existing suites `fouc-prevention`, `hydration-marker`, `header-sidebar`, `dark-theme` — verify: all pass; tests: T13
- [ ] 8. MANUAL, NOT DONE BY AGENT (needs real devices and a preview deployment): execute the manual checklist and kill-switch test in a preview environment; record results in the PR/issue with device limitations — verify: PR/issue lists a result per item; tests: T14, T15

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [x] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [x] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements (docs-only change, i.e. every changed file is `.md`: build only). Use commands from the README / CLAUDE.md / AGENTS.md and CI config. All must pass before any push.
- [x] All tasks above marked complete

## PR and Merge

- [ ] Commit, push, open PR to `main`; body includes `Closes #767`
- [ ] Mark issue in-review
- [ ] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [ ] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [ ] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [ ] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
- [ ] Record the `.verity` reflection (`verity reflect`) naming `src/e2e/pwa.spec.ts`, `playwright.config.ts`, `docs/pwa.md`

Note: consolidated with sibling specs on main (`pwa-manifest`, `pwa-head`, `pwa-theme-color`, `pwa-headers`, `pwa-service-worker`) instead of a single `pwa.spec.ts`; SW is blocked by default via `serviceWorkers: "block"` in `playwright.config.ts` (Decision 1 fallback) with `pwa-sw-isolation.spec.ts` asserting it.
