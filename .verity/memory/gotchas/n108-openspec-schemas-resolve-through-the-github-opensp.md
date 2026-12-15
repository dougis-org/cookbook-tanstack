---
schema: 1
id: n108-openspec-schemas-resolve-through-the-github-opensp
kind: gotcha
title: "OpenSpec schemas resolve through the .github/openspec-shared submodule (openspec/schemas is a symlink), so a fresh git worktree reports 'Schema sdd-with-feedback-loop not found' until 'git submodule u"
domains: []
file_globs: []
confidence: 0.7
status: active
source: agent
created_by: reflect
created_at: 2026-10-25T01:09:06.061013+00:00
updated_at: 2026-10-25T01:09:06.061013+00:00
related: []
supersedes: []
superseded_by: null
contradicts: []
caused_by: []
example_of: []
---

# OpenSpec schemas resolve through the .github/openspec-shared submodule (openspec/schemas is a symlink), so a fresh git worktree reports 'Schema sdd-with-feedback-loop not found' until 'git submodule u

OpenSpec schemas resolve through the .github/openspec-shared submodule (openspec/schemas is a symlink), so a fresh git worktree reports 'Schema sdd-with-feedback-loop not found' until 'git submodule update --init .github/openspec-shared' is run in it. Also: the verity guard runs before the whole Bash command, so edits chained before 'git commit' in one command never apply when the gate blocks; edit first, commit in a separate call. Delta MODIFIED headers must match the main spec header text exactly and carry all existing scenarios (openspec validate enforces this); openspec/specs/print-preferences/spec.md is structurally invalid (delta headers in a main spec) and needs repair before archive.
