---
schema: 1
id: n110-codacy-static-code-analysis-fails-prs-with-critica
kind: gotcha
title: "Codacy Static Code Analysis fails PRs with critical NoSQL-injection findings on raw Mongo filters built from variables in Playwright specs (src/e2e/print-preferences.spec.ts); fix is to route every us"
domains: []
file_globs: []
confidence: 0.7
status: active
source: agent
created_by: reflect
created_at: 2026-10-25T19:40:07.463018+00:00
updated_at: 2026-10-25T19:40:07.463018+00:00
related: []
supersedes: []
superseded_by: null
contradicts: []
caused_by: []
example_of: []
---

# Codacy Static Code Analysis fails PRs with critical NoSQL-injection findings on raw Mongo filters built from variables in Playwright specs (src/e2e/print-preferences.spec.ts); fix is to route every us

Codacy Static Code Analysis fails PRs with critical NoSQL-injection findings on raw Mongo filters built from variables in Playwright specs (src/e2e/print-preferences.spec.ts); fix is to route every user lookup through helpers (findUserByEmail/updateUserByEmail) that assert a plain email string and use { email: { $eq: value } }. Also: Better-Auth additionalFields validator.input with z.enum (src/lib/auth.ts) rejects invalid print placement values on the real updateUser path (src/lib/__tests__/auth-print-placement.integration.test.ts); integration tests of real auth config must await import('@/lib/auth') in beforeAll and mock better-auth/tanstack-start and @/lib/mail.
