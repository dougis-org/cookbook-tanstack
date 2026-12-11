# Tasks

Process details (worktree, issue lifecycle, review, PR triage loop, archive) are defined in `skills/openspec-apply-change` and `skills/openspec-archive-change`. Follow them; do not restate them here.

Ownership: Implementer: TBD | Reviewer(s): TBD | Required approvals: 1 human (owner)

Dependencies (see `design.md`): manifest, service-worker, icons and offline-page sibling issues under epic #759 provide the files; this change must not create them. Merge together with the siblings.

## Preparation

- [ ] Enter the change's worktree `.worktrees/pwa-headers` (create from `origin/<default-branch>` if missing) and confirm the branch is pushed to remote

## Preflight

- [ ] Verify `pr-review-toolkit:review-pr` is available; if not, halt, tell the user the plugin is required with install guidance, and wait for confirmation

## Execution

One item per task: state how completion is verified and which `tests.md` cases it satisfies. Write the failing test first.

- [ ] Mark issue #765 in-progress (apply skill, "Issue lifecycle")
- [ ] 1. Add `src/lib/pwa-headers.ts` (`PWA_PATHS`, `pwaRouteRules`) test-first, and wire it into `nitro({ routeRules })` in `vite.config.ts` — verify: `npx vitest run src/lib/__tests__/pwa-headers.test.ts` passes; `npm run build` succeeds; tests: T1, T2
- [ ] 2. Write `src/e2e/pwa-headers.spec.ts` (Playwright `request` fixture, `maxRedirects: 0`, no cookies) covering status, content-type, cache-control per path; run red against `npm run build` + `node .output/server/index.mjs`, record `curl -I` output — verify: spec fails for the right reason before the rules, passes after; tests: T3, T4, T5, T6
- [ ] 3. If `routeRules` do not affect `public/` files on the production server, implement the fallback chosen in design Decision 1 (publicAssets headers or a server handler) — verify: T3-T6 green on the built server; tests: T3, T4, T5, T6
- [ ] 4. Add validator/conditional-request assertions for `/sw.js` — verify: etag/last-modified present, `If-None-Match` returns 304; tests: T7
- [ ] 5. Add unauthenticated/no-redirect assertions for all PWA paths, including a non-primary `Host` header case, and decide the domain-redirect exemption per design Decision 4 (add a `domain-redirect` delta spec plus test in `src/__tests__/domain-redirect.test.ts` only if the middleware intercepts `/sw.js`) — verify: all paths 200 with no `location`; tests: T8, T9
- [ ] 6. Add manifest relative `scope`/`start_url` assertion — verify: values start with `/`; tests: T10
- [ ] 7. Add CSP-posture, `robots.txt`/`ads.txt` regression assertions — verify: spec green; tests: T11, T12
- [ ] 8. Document the old-host unregister path and paste real `curl -I` output into the PR description; append one bullet to `src/e2e/README.md` — verify: PR body contains both; tests: T13
- [ ] 9. Reconcile with sibling PRs (file names `/manifest.webmanifest`, `/sw.js`, `/offline.html`, `/icons/*`, hashed icon names) and update `PWA_PATHS` if they differ — verify: spec green with all sibling branches merged locally; tests: T3-T6

Reuse existing project code before writing new logic.

## Pre-Commit Code Review

- [ ] Before every commit, run the `openspec-review-code` sub-agent and silently apply all clearly-correct findings, then re-run tests (first review covers the branch; later ones only changes since the last reviewed commit)

## Validation

- [ ] Run the repo's local equivalents of its CI checks: tests, build, lint/static analysis/type checks, security checks, and coverage requirements. Use commands from the README / CLAUDE.md / AGENTS.md and CI config; run the E2E spec against the production build (`npm run build`, then `PORT=3000 node .output/server/index.mjs` and `npx playwright test src/e2e/pwa-headers.spec.ts`). All must pass before any push.
- [ ] All tasks above marked complete

## PR and Merge

- [ ] Commit, push, open PR to `main`; body includes `Closes #765`
- [ ] Mark issue in-review
- [ ] Run the apply skill's PR triage loop (review-pr sub-agent plus `gh pr checks --required --watch --fail-fast`; at most two fix iterations, then escalate)
- [ ] Enable auto-merge (`gh pr merge <PR-URL> --auto --merge`, never `--admin`) only after the triage loop is clean, then watch until `MERGED`
- [ ] Apply is complete only when the PR is merged with every required CI check and quality gate passing. Fix failures in code; never waive, lower, skip, or disable a check.

Blocking: CI failure, security finding, or unresolved review comment → fix → validate locally → push → re-check.

## Post-Merge

- [ ] Run `/opsx:archive` (spec sync, single-commit archive via doc-branch PR with auto-merge, worktree removal, branch prune)
