# VERITY.md — Quality Gate

> This project uses [Verity](https://verity.md) to enforce quality and security standards on AI-generated code.

**URL:** https://server.verity.md/functions/v1
**Project:** de03bb0a-400d-4d30-8b97-ef4786ddd6e4
**Standard:** v1 (adopted from the service, created by claude-code)

## Quality Dimensions
- comprehensibility
- modularity
- type\_safety
- test\_adequacy

## Security Patterns
- no-hardcoded-secrets
- input-sanitization
- parameterized-queries
- dependency-verification
- no-unsafe-deserialization
- access-control-checks
- config-file-integrity

## Project Patterns
- better-auth-session-verification
- mongoose-no-string-interpolation-queries
- tanstack-route-export-pattern
- theme-token-usage
- db-singleton-access

## How It Works
Every time the coding agent stops, the Verity hook:
1. Runs static analysis via @codacy/analysis-cli
2. Sends results + code to the Verity service
3. An independent model reviews the code
4. Returns PASS / WARN / FAIL with actionable findings

_This Standard came from the service — the team's shared version. To change it,
edit `.verity/standard.yaml` and run `verity standard push`, or re-synthesize
from the codebase with `verity standard synthesize --force`._
