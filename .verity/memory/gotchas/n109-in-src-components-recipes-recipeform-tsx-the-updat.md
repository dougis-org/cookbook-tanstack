---
schema: 1
id: n109-in-src-components-recipes-recipeform-tsx-the-updat
kind: gotcha
title: "In src/components/recipes/RecipeForm.tsx the update payload built notes as values.notes || undefined, and recipes.update does a Mongo $set that drops undefined keys, so clearing the public Notes field"
domains: []
file_globs:
  - "src/components/recipes/RecipeForm.tsx"
  - "src/components/recipes/RecipeFormPrivateNotes.tsx"
confidence: 0.7
status: active
source: agent
created_by: reflect
created_at: 2026-10-25T01:56:17.949638+00:00
updated_at: 2026-10-25T01:56:17.949638+00:00
related: []
supersedes: []
superseded_by: null
contradicts: []
caused_by: []
example_of: []
---

# In src/components/recipes/RecipeForm.tsx the update payload built notes as values.notes || undefined, and recipes.update does a Mongo $set that drops undefined keys, so clearing the public Notes field

In src/components/recipes/RecipeForm.tsx the update payload built notes as values.notes || undefined, and recipes.update does a Mongo $set that drops undefined keys, so clearing the public Notes field never persisted. Edit mode must send an empty string (notes: isEdit ? values.notes ?? '' : values.notes || undefined). This surfaced via the Move to Private Notes action in src/components/recipes/RecipeFormPrivateNotes.tsx; unit and E2E tests had asserted the buggy undefined until a PR review caught it. Also: only offer Move when the private note loaded successfully, otherwise the upsert can overwrite an unseen note.
