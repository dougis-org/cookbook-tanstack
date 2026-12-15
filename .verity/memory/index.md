# Project Memory Index

*Auto-generated — managed by verity CLI. Do not hand-edit; changes are overwritten.*

> If you are an AI coding agent reading this via CLAUDE.md: scan the catalog below for any node whose title, kind, or file scope is relevant to the task the user just asked you to do. Open the matching files via the Read tool before writing code. Most projects accumulate dozens to hundreds of nodes — do not read them all; pick the few that fit the current change.

## decisions/ (50)

- [[n036-make-pr-comment-update-steps-non-blocking]] — **Make PR comment/update steps non-blocking**
  *decision* · 84% · scope: `.github/workflows/*.yml`
- [[n037-use-a-printfooter-slot-on-recipedetail-for-cookboo]] — **Use a printFooter slot on RecipeDetail for cookbook-only trailing content**
  *decision* · 83% · scope: `src/components/recipes/RecipeDetail.tsx`, `src/routes/cookbooks.$cookbookId_.print.tsx`, `openspec/changes/archive/2026-10-24-customize-recipe-print-header-footer/design.md`
- [[n038-keep-recipedetail-presentational-resolve-personal]] — **Keep RecipeDetail presentational; resolve personal notes in the route**
  *decision* · 84% · scope: `src/routes/recipes/**`
- [[n039-reuse-the-same-trpc-query-options-to-keep-the-priv]] — **Reuse the same TRPC query options to keep the private-note cache key stable**
  *decision* · 80%
- [[n040-seed-theme-state-in-playwright-before-navigation-f]] — **Seed theme state in Playwright before navigation for pre-hydration cases**
  *decision* · 88%
- [[n041-keep-hydration-and-styling-dependent-theme-checks]] — **Keep hydration- and styling-dependent theme checks in E2E tests**
  *decision* · 84% · scope: `openspec/changes/archive/2026-10-02-e2e-hydration-wait-migration/tasks.md`
- [[n042-keep-better-auth-configuration-centralized-and-sha]] — **Keep Better Auth configuration centralized and shape-tested**
  *decision* · 87% · scope: `src/lib/auth.ts`, `**/*better-auth*`
- [[n043-keep-oauth-single-client-until-there-is-a-real-sec]] — **Keep OAuth single-client until there is a real second consumer**
  *decision* · 82%
- [[n044-reconcile-theme-context-with-server-session-after]] — **Reconcile theme context with server session after hydration**
  *decision* · 88% · scope: `src/**/ThemeContext.*`
- [[n065-warm-production-and-authentication-endpoints-befor]] — **Warm production and authentication endpoints before production-mode E2E tests**
  *decision* · 84%
- [[n066-generate-better-auth-secrets-at-ci-job-runtime]] — **Generate Better Auth secrets at CI job runtime**
  *decision* · 90% · scope: `.github/workflows/*test*.yml`
- [[n067-warm-all-lazy-loaded-ssr-paths-before-production-s]] — **Warm all lazy-loaded SSR paths before production-server E2E tests**
  *decision* · 84% · scope: `.github/workflows/**`
- [[n068-use-one-bounded-bot-managed-pr-status-comment]] — **Use one bounded bot-managed PR status comment**
  *decision* · 82% · scope: `.github/workflows/**`
- [[n069-never-auto-commit-dependency-lockfile-changes-from]] — **Never auto-commit dependency lockfile changes from pull-request CI**
  *decision* · 93% · scope: `.github/workflows/*`, `package-lock.json`
- [[n070-preserve-legacy-account-routes-as-redirects-during]] — **Preserve legacy account routes as redirects during UX consolidation**
  *decision* · 82% · scope: `**/account/**`
- [[n071-allowlist-and-safely-escape-theme-ids-in-bootstrap]] — **Allowlist and safely escape theme IDs in bootstrap scripts**
  *decision* · 91%
- [[n072-require-both-shell-visibility-and-router-idle-befo]] — **Require both shell visibility and router idle before treating pages as hydrated**
  *decision* · 86% · scope: `**/e2e/**`
- [[n073-warm-both-the-application-root-and-auth-session-en]] — **Warm both the application root and auth session endpoint before E2E tests**
  *decision* · 82% · scope: `.github/workflows/**`
- [[n074-preserve-legacy-account-routes-as-authenticated-re]] — **Preserve legacy account routes as authenticated redirects**
  *decision* · 88% · scope: `src/routes/**/account*.tsx`
- [[n075-scope-public-recipe-ad-eligibility-with-explicit-p]] — **Scope public recipe ad eligibility with explicit PageLayout roles**
  *decision* · 89%
- [[n076-reject-external-avatar-urls-unless-an-image-provid]] — **Reject external avatar URLs unless an image provider is explicitly allowlisted**
  *decision* · 91% · scope: `**/account/**`
- [[n077-validate-session-objectids-before-constructing-aut]] — **Validate session ObjectIds before constructing authorization filters**
  *decision* · 86% · scope: `**/account/**`
- [[n078-use-the-shared-better-auth-collection-helper-for-u]] — **Use the shared Better Auth collection helper for user data access**
  *decision* · 88%
- [[n079-normalize-user-search-input-and-enforce-a-2-254-ch]] — **Normalize user search input and enforce a 2–254 character bound**
  *decision* · 82% · scope: `**/routers/users.ts`, `src/components/account/SharingSection.tsx`, `src/components/account/SharesIGiveList.tsx`
- [[n080-bound-and-trim-users-router-search-input-before-qu]] — **Bound and trim users-router search input before querying**
  *decision* · 86% · scope: `src/components/account/SharingSection.tsx`, `src/components/account/SharesIGiveList.tsx`
- [[n081-escape-user-search-text-before-constructing-mongod]] — **Escape user search text before constructing MongoDB regex filters**
  *decision* · 93%
- [[n082-bound-and-normalize-user-search-input-before-query]] — **Bound and normalize user-search input before querying**
  *decision* · 86% · scope: `src/components/account/SharingSection.tsx`, `src/components/account/SharesIGiveList.tsx`
- [[n083-trim-and-bound-users-router-search-input-before-ex]] — **Trim and bound users-router search input before executing queries**
  *decision* · 82%
- [[n084-bound-and-normalize-user-search-input-before-datab]] — **Bound and normalize user-search input before database access**
  *decision* · 86% · scope: `src/components/account/SharingSection.tsx`, `src/components/account/SharesIGiveList.tsx`
- [[n085-enforce-bounded-trimmed-input-before-user-search-q]] — **Enforce bounded, trimmed input before user-search query construction**
  *decision* · 86% · scope: `src/**/routers/users*`, `src/components/account/SharingSection.tsx`, `src/components/account/SharesIGiveList.tsx`
- [[n086-require-verified-executive-chef-authorization-for]] — **Require verified executive-chef authorization for authenticated user search**
  *decision* · 87%
- [[n087-model-account-wide-sharing-as-unique-owner-to-reci]] — **Model account-wide sharing as unique owner-to-recipient grants**
  *decision* · 90% · scope: `**/*library*share*`, `**/models/*share*`
- [[n088-represent-shared-cookbook-content-as-live-owner-re]] — **Represent shared cookbook content as live owner references**
  *decision* · 92% · scope: `**/*shared*recipe*`, `openspec/changes/archive/2026-09-30-share-my-library/design.md`
- [[n089-resolve-shared-owner-access-in-request-context-and]] — **Resolve shared-owner access in request context and fail closed on tier lookup errors**
  *decision* · 88%
- [[n090-retain-sharing-grants-and-evaluate-tier-eligibilit]] — **Retain sharing grants and evaluate tier eligibility at read time**
  *decision* · 86% · scope: `openspec/changes/archive/2026-09-30-share-my-library/design.md`, `openspec/changes/archive/2026-09-30-share-my-library/proposal.md`
- [[n091-retain-sharing-grants-across-owner-tier-changes]] — **Retain sharing grants across owner tier changes**
  *decision* · 88% · scope: `openspec/changes/archive/2026-09-30-share-my-library/design.md`
- [[n092-exclude-pending-verification-content-from-shared-o]] — **Exclude pending-verification content from shared-owner visibility results**
  *decision* · 88%
- [[n093-use-the-database-singleton-as-the-sole-mongodb-con]] — **Use the database singleton as the sole MongoDB connection entry point**
  *decision* · 73% · scope: `**/db/**`
- [[n096-allow-list-fields-returned-by-sharing-list-endpoin]] — **Allow-list fields returned by sharing-list endpoints**
  *decision* · 72% · scope: `openspec/changes/archive/2026-09-30-share-my-library-sharing-router/design.md`, `openspec/specs/library-sharing-router/spec.md`, `src/components/account/SharesIGiveList.tsx`
- [[n097-keep-collaborator-lookup-outages-retryable-without]] — **Keep collaborator lookup outages retryable without broadening shared access**
  *decision* · 75%
- [[n098-keep-alexa-integration-adapters-read-only]] — **Keep Alexa integration adapters read-only**
  *decision* · 77% · scope: `**/alexa/**`
- [[n099-fail-visibly-when-collaborator-cookbook-lookup-fai]] — **Fail visibly when collaborator cookbook lookup fails**
  *decision* · 72% · scope: `**/trpc/**`
- [[n100-fail-closed-when-resolving-shared-cookbook-access]] — **Fail closed when resolving shared cookbook access**
  *decision* · 76%
- [[n101-project-only-public-fields-from-joined-users-in-sh]] — **Project only public fields from joined users in sharing listings**
  *decision* · 79%
- [[n102-keep-personal-and-eligibility-data-out-of-sharing]] — **Keep personal and eligibility data out of sharing-grant results**
  *decision* · 79% · scope: `**/library-sharing/**`, `src/components/account/__tests__/SharingSection.test.tsx`, `src/components/account/SharingSection.tsx`
- [[n103-resolve-shared-cookbook-entries-through-caller-vis]] — **Resolve shared cookbook entries through caller visibility at read time**
  *decision* · 83%
- [[n104-resolve-shared-cookbook-recipes-at-read-time]] — **Resolve shared cookbook recipes at read time**
  *decision* · 79%
- [[n105-keep-cross-owner-cookbook-entries-as-read-time-ref]] — **Keep cross-owner cookbook entries as read-time references**
  *decision* · 82%
- [[n106-derive-mutation-coverage-from-registered-router-pr]] — **Derive mutation coverage from registered router procedures**
  *decision* · 78%
- [[n107-account-page-sharingsection-pr-690-src-components]] — **Account-page SharingSection (PR #690, src/components/account/SharingSection.tsx): TanStack Query v5's focusManager listens for 'visibilitychange' and 'focus' on window specifically, not on document —**
  *decision* · 70%

## quality/ (1)

- [[n111-writing-database-tests]] — **Writing database tests**
  *quality* · 60%

## gotchas/ (5)

- [[n094-the-design-md-prescribed-exists-then-aggregate-gua]] — **The design.md-prescribed exists()-then-aggregate() guard pattern for cheap query-count optimizations is a trap: an existence-check guard before a conditional query never actually reduces total round-t**
  *gotcha* · 70% · scope: `src/server/trpc/context.ts`, `openspec/changes/archive/2026-09-25-share-my-library-foundation/design.md`, `openspec/changes/archive/2026-09-25-share-my-library-foundation/specs/library-sharing-foundation/spec.md`
- [[n095-when-multiple-worktrees-checkouts-share-one-local]] — **When multiple worktrees/checkouts share one local MongoDB instance (mongodb://localhost:27017/cookbook, the Docker default), Better-Auth's JWKS keys are shared too. If a stale JWKS record exists (encr**
  *gotcha* · 70% · scope: `docker-compose.yml`
- [[n108-openspec-schemas-resolve-through-the-github-opensp]] — **OpenSpec schemas resolve through the .github/openspec-shared submodule (openspec/schemas is a symlink), so a fresh git worktree reports 'Schema sdd-with-feedback-loop not found' until 'git submodule u**
  *gotcha* · 70%
- [[n109-in-src-components-recipes-recipeform-tsx-the-updat]] — **In src/components/recipes/RecipeForm.tsx the update payload built notes as values.notes || undefined, and recipes.update does a Mongo $set that drops undefined keys, so clearing the public Notes field**
  *gotcha* · 70% · scope: `src/components/recipes/RecipeForm.tsx`, `src/components/recipes/RecipeFormPrivateNotes.tsx`
- [[n110-codacy-static-code-analysis-fails-prs-with-critica]] — **Codacy Static Code Analysis fails PRs with critical NoSQL-injection findings on raw Mongo filters built from variables in Playwright specs (src/e2e/print-preferences.spec.ts); fix is to route every us**
  *gotcha* · 70%

## patterns/ (1)

- [[n014-conventions]] — **Conventions**
  *pattern* · 60%

## domain/ (9)

- [[n001-project-overview]] — **Project overview**
  *domain* · 60% · scope: `src/**/*`
- [[n002-project-purpose]] — **Project purpose**
  *domain* · 50% · scope: `**/*`
- [[n010-project-overview]] — **Project Overview**
  *domain* · 60%
- [[n011-quick-setup]] — **Quick Setup**
  *domain* · 60%
- [[n012-commands]] — **Commands**
  *domain* · 60%
- [[n013-architecture]] — **Architecture**
  *domain* · 60%
- [[n015-development-workflow]] — **Development Workflow**
  *domain* · 60%
- [[n016-completed-additions]] — **Completed additions**
  *domain* · 60%
- [[n017-project-memory]] — **Project Memory**
  *domain* · 60%

## integrations/ (7)

- [[n003-react]] — **react**
  *integration* · 50% · scope: `src/**/*.tsx`, `src/test-helpers/mocks.ts`
- [[n004-tanstack-start]] — **tanstack-start**
  *integration* · 50%
- [[n005-tanstack-router]] — **tanstack-router**
  *integration* · 50%
- [[n006-mongoose]] — **mongoose**
  *integration* · 50%
- [[n007-better-auth]] — **better-auth**
  *integration* · 50%
- [[n008-trpc]] — **trpc**
  *integration* · 50%
- [[n009-vite]] — **vite**
  *integration* · 50% · scope: `vite.config.*`

