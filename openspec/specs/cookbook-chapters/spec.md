# cookbook-chapters Specification

## Purpose

Defines the cookbook chapter data model, CRUD and reordering APIs, detail-page chapter management UI, Table of Contents chapter grouping, category-based chapter building, and title-based recipe sorting.

## Requirements

### Requirement: Chapter data model
The Cookbook document SHALL embed a `chapters` array of `{ _id, name, orderIndex }` entries and each recipe stub SHALL carry an optional `chapterId` field that references a chapter in that array.

#### Scenario: No chapters on new cookbook
- **WHEN** a cookbook is created
- **THEN** its `chapters` array is empty and no recipe stub has a `chapterId`

#### Scenario: Recipe stubs include chapterId when chapters exist
- **WHEN** a cookbook has one or more chapters
- **THEN** every recipe stub in `recipes[]` has a `chapterId` that matches an entry in `chapters[]`

### Requirement: Create chapter
The system SHALL allow the cookbook owner to create a new chapter via `cookbooks.createChapter`. The new chapter SHALL be named `"Chapter N"` where N is `chapters.length + 1` at creation time.

#### Scenario: First chapter migrates existing recipes
- **WHEN** the owner calls `createChapter` on a cookbook that has recipes but no chapters
- **THEN** a chapter named "Chapter 1" is created AND all existing recipe stubs are assigned to it in a single atomic update

#### Scenario: Subsequent chapter is added empty
- **WHEN** the owner calls `createChapter` on a cookbook that already has chapters
- **THEN** a new chapter is appended with the next sequential default name and no recipes are reassigned

#### Scenario: Non-owner cannot create chapter
- **WHEN** a user who does not own the cookbook calls `createChapter`
- **THEN** the server returns a FORBIDDEN error

### Requirement: Rename chapter
The system SHALL allow the cookbook owner to rename a chapter via `cookbooks.renameChapter`. The new name SHALL be stored immediately.

#### Scenario: Owner renames chapter inline
- **WHEN** the owner submits a new name via the pencil-icon rename UI
- **THEN** the chapter name is updated and the new name is reflected in the list

#### Scenario: Non-owner cannot rename
- **WHEN** a non-owner calls `renameChapter`
- **THEN** the server returns a FORBIDDEN error

### Requirement: Delete chapter
The system SHALL allow the cookbook owner to delete a chapter via `cookbooks.deleteChapter`.

#### Scenario: Delete chapter with recipes — recipes move to first remaining
- **WHEN** the owner deletes a chapter that contains recipes and at least one other chapter exists
- **THEN** all recipes from the deleted chapter are reassigned to the chapter with the lowest `orderIndex` AND the deleted chapter is removed

#### Scenario: Delete last chapter — recipes become unchaptered
- **WHEN** the owner deletes the only remaining chapter
- **THEN** all recipe stubs have their `chapterId` cleared AND the `chapters` array becomes empty

#### Scenario: Non-owner cannot delete
- **WHEN** a non-owner calls `deleteChapter`
- **THEN** the server returns a FORBIDDEN error

### Requirement: Reorder chapters
The system SHALL allow the cookbook owner to reorder chapters via `cookbooks.reorderChapters`, accepting an ordered array of all chapter IDs.

#### Scenario: Chapter order is persisted
- **WHEN** the owner submits a new chapter ID order
- **THEN** each chapter's `orderIndex` is updated to match the submitted order

#### Scenario: Non-owner cannot reorder chapters
- **WHEN** a non-owner calls `reorderChapters`
- **THEN** the server returns a FORBIDDEN error

### Requirement: Add recipe with chapter assignment
When chapters exist, `cookbooks.addRecipe` SHALL require a `chapterId`. When no chapters exist, `chapterId` SHALL be ignored.

#### Scenario: Recipe added to specified chapter
- **WHEN** the owner calls `addRecipe` with a valid `chapterId` on a cookbook that has chapters
- **THEN** the recipe stub is added with that `chapterId` and an appropriate `orderIndex` at the end of that chapter's recipes

#### Scenario: Missing chapterId when chapters exist returns error
- **WHEN** `addRecipe` is called without a `chapterId` on a cookbook that has chapters
- **THEN** the server returns a BAD_REQUEST error

#### Scenario: Adding recipe to chapter-free cookbook unchanged
- **WHEN** `addRecipe` is called on a cookbook with no chapters
- **THEN** the recipe is added without a `chapterId` (existing behavior)

### Requirement: Reorder recipes across chapters
`cookbooks.reorderRecipes` SHALL accept `{ cookbookId, chapters: [{ chapterId, recipeIds }] }` and replace the full recipe ordering in a single update.

#### Scenario: Within-chapter reorder is persisted
- **WHEN** the owner drags a recipe to a new position within the same chapter
- **THEN** the recipe's `orderIndex` within that chapter is updated

#### Scenario: Cross-chapter recipe move is persisted
- **WHEN** the owner drags a recipe from one chapter to another
- **THEN** the recipe stub's `chapterId` is updated to the target chapter and `orderIndex` values reflect the new position

#### Scenario: Recipe dragged into an empty chapter is assigned to that chapter
- **WHEN** the owner drags a recipe from a chapter that contains two or more recipes into a chapter that is currently empty
- **THEN** the recipe stub's `chapterId` is updated to the empty target chapter, the source chapter retains its remaining recipes, and the moved recipe appears in the target chapter after the page re-renders

#### Scenario: Full-state replace is atomic
- **WHEN** `reorderRecipes` is called
- **THEN** the entire `recipes` array is replaced in a single `$set` operation

### Requirement: Cookbook list shows chapter count
The `cookbooks.list` query SHALL include `chapterCount` for each cookbook. The CookbookCard component SHALL display chapter count alongside recipe count when `chapterCount > 0`.

#### Scenario: No chapters — only recipe count shown
- **WHEN** a cookbook has no chapters
- **THEN** CookbookCard shows only the recipe count (e.g. "12 recipes")

#### Scenario: Chapters exist — both counts shown
- **WHEN** a cookbook has one or more chapters
- **THEN** CookbookCard shows both counts (e.g. "12 recipes · 3 chapters")

### Requirement: Cookbook detail header shows chapter count and management buttons
The cookbook detail page SHALL show the chapter count (when chapters exist) and SHALL show "+ New Chapter" and "+ Add Recipe" buttons to the owner.

#### Scenario: Owner sees both action buttons
- **WHEN** an authenticated owner views a cookbook detail page
- **THEN** both "+ New Chapter" and "+ Add Recipe" buttons are visible in the header

#### Scenario: Non-owner sees neither action button
- **WHEN** a non-owner views a cookbook detail page
- **THEN** neither "+ New Chapter" nor "+ Add Recipe" is rendered

### Requirement: Expanded recipe list with chapter headers
When chapters exist, the cookbook detail recipe list SHALL render chapter headers between chapter groups. Chapter headers SHALL show an inline pencil icon for renaming (owner only). The list SHALL include a collapse toggle button.

#### Scenario: Chapter headers render between recipe groups
- **WHEN** a cookbook with chapters is viewed in expanded mode
- **THEN** each chapter's name renders as a styled header above its recipes

#### Scenario: Pencil icon visible to owner on hover
- **WHEN** the owner hovers over a chapter header
- **THEN** the pencil (rename) icon becomes visible

#### Scenario: Pencil icon not rendered for non-owner
- **WHEN** a non-owner views a cookbook with chapters
- **THEN** no pencil icon is rendered on chapter headers

#### Scenario: No chapter UI when no chapters exist
- **WHEN** a cookbook has no chapters
- **THEN** the recipe list renders as a flat list with no chapter headers and no collapse toggle

### Requirement: Collapsed (chapter-sort) mode
The cookbook detail recipe list SHALL support a collapsed mode toggled by a chevron icon at the top of the recipe section. In collapsed mode each chapter renders as a single draggable row.

#### Scenario: Toggle switches to collapsed mode
- **WHEN** the owner clicks the collapse toggle
- **THEN** chapter headers collapse to single rows showing chapter name and recipe count, and recipe rows are hidden

#### Scenario: Chapters are sortable in collapsed mode
- **WHEN** the owner drags a chapter row in collapsed mode
- **THEN** the chapter order is updated and `reorderChapters` is called

#### Scenario: Toggle returns to expanded mode
- **WHEN** the owner clicks the expand toggle in collapsed mode
- **THEN** the full recipe list is restored

### Requirement: Add Recipe modal chapter picker
When chapters exist, the Add Recipe modal SHALL display a required chapter picker. When no chapters exist the modal SHALL behave as before.

#### Scenario: Chapter dropdown shown when chapters exist
- **WHEN** the owner opens the Add Recipe modal on a cookbook that has chapters
- **THEN** a chapter picker dropdown is displayed and must be selected before submitting

#### Scenario: Chapter dropdown not shown when no chapters
- **WHEN** the owner opens the Add Recipe modal on a cookbook with no chapters
- **THEN** no chapter picker is displayed

### Requirement: TOC renders chapter sections
The TOC page SHALL render chapter names as section headers when chapters exist. Recipe numbering SHALL be global (continuing across chapters).

#### Scenario: Chapter headers in TOC
- **WHEN** a cookbook with chapters is viewed on the TOC page
- **THEN** each chapter's name is rendered as a section header above its recipes

#### Scenario: Global recipe numbering
- **WHEN** a cookbook with multiple chapters is viewed on the TOC page
- **THEN** recipe numbers are sequential across all chapters (e.g. Chapter 1 has 1–3, Chapter 2 starts at 4)

#### Scenario: Flat TOC when no chapters
- **WHEN** a cookbook with no chapters is viewed on the TOC page
- **THEN** the TOC renders as a flat numbered list (existing behavior)

### Requirement: Build chapters by category

The system SHALL allow the cookbook owner or an `editor` collaborator to bulk-create or merge chapters via `cookbooks.buildChaptersByCategory`. It SHALL group only unchaptered recipe stubs by category (`classificationName`, or `"Uncategorized"` when absent), merge case-insensitively (trimmed) into matching existing chapters or create new chapters alphabetically after existing ones, and apply the result in a single atomic update unless `dryRun` is set.

#### Scenario: Only unchaptered recipes are examined

- **GIVEN** a cookbook has one existing chapter "Family Favorites" containing recipe A, and recipes B and C are not in any chapter
- **WHEN** the owner calls `buildChaptersByCategory`
- **THEN** recipe A's `chapterId` and `orderIndex` are unchanged, and only recipes B and C are grouped and assigned into chapters

#### Scenario: Uncategorized recipes get their own chapter

- **GIVEN** an unchaptered recipe has `classificationId` set to `null`
- **WHEN** `buildChaptersByCategory` is called
- **THEN** a chapter named "Uncategorized" is created (or merged into, if one already exists by that name) and the recipe is assigned to it

#### Scenario: Category matching an existing chapter name merges instead of duplicating

- **GIVEN** a cookbook has an existing chapter named "Dessert" and an unchaptered recipe whose category is "dessert "
- **WHEN** `buildChaptersByCategory` is called
- **THEN** the recipe is assigned to the existing "Dessert" chapter, that chapter's `orderIndex` is unchanged, and no new "Dessert"-named chapter is created

#### Scenario: New chapters are ordered alphabetically after existing chapters

- **GIVEN** a cookbook has one existing chapter at `orderIndex: 0` and unchaptered recipes spanning categories "Breakfast" and "Appetizer", neither of which matches an existing chapter name
- **WHEN** `buildChaptersByCategory` is called
- **THEN** a new "Appetizer" chapter is created at `orderIndex: 1` and a new "Breakfast" chapter is created at `orderIndex: 2`

#### Scenario: First-chapter creation parity

- **GIVEN** a cookbook has no chapters and its recipes span two categories
- **WHEN** `buildChaptersByCategory` is called
- **THEN** two new chapters are created starting at `orderIndex: 0`, and every recipe stub receives a `chapterId` matching its category's chapter

#### Scenario: No unchaptered recipes is a no-op

- **GIVEN** every recipe stub in a cookbook already has a `chapterId`
- **WHEN** `buildChaptersByCategory` is called
- **THEN** no chapters are created, no recipe stubs are modified, and the returned summary reports zero created and zero merged groups

#### Scenario: Full-state replace is atomic

- **WHEN** `buildChaptersByCategory` commits (i.e. `dryRun` is not set)
- **THEN** the entire `chapters` array and the entire `recipes` array are replaced in a single `$set` operation on the cookbook document

#### Scenario: Non-owner/non-editor cannot build chapters by category

- **WHEN** a user who is neither the cookbook owner nor an `editor` collaborator calls `buildChaptersByCategory`
- **THEN** the server returns a FORBIDDEN error and no data is modified

#### Scenario: Dry-run preview does not modify data

- **WHEN** `buildChaptersByCategory` is called with `dryRun: true`
- **THEN** the same grouping/merge computation runs and is returned in the summary, but no chapters are created and no recipe stubs are modified

### Requirement: Cookbook detail header "Build Chapters by Category" action

The cookbook detail page SHALL show a "Build Chapters by Category" button to the owner and to `editor` collaborators, alongside "+ New Chapter" and "+ Add Recipe". Clicking it SHALL open a preview modal (populated via a dry-run call) summarizing the chapters to be created and the chapters recipes will merge into, with a confirm action that commits the operation.

#### Scenario: Button visible to owner and editor collaborators

- **WHEN** an owner or `editor` collaborator views a cookbook detail page
- **THEN** the "Build Chapters by Category" button is rendered in the header alongside "+ New Chapter" and "+ Add Recipe"

#### Scenario: Button not rendered for non-owner, non-editor viewers

- **WHEN** a viewer who is not the owner or an `editor` collaborator views a cookbook detail page
- **THEN** the "Build Chapters by Category" button is not rendered

#### Scenario: Button disabled when there are no unchaptered recipes

- **GIVEN** every recipe in the cookbook already has a `chapterId`, or the cookbook has no recipes
- **WHEN** the owner views the cookbook detail page
- **THEN** the "Build Chapters by Category" button is rendered but disabled

#### Scenario: Clicking the button shows a preview before committing

- **GIVEN** a cookbook has unchaptered recipes spanning two categories, one of which matches an existing chapter name
- **WHEN** the owner clicks "Build Chapters by Category"
- **THEN** a modal opens showing one chapter to be created and one chapter to be merged into, each with its recipe count, and no chapters are created until the owner confirms

#### Scenario: Confirming the preview commits the operation

- **WHEN** the owner confirms the preview modal
- **THEN** `buildChaptersByCategory` is called without `dryRun`, the cookbook detail view reflects the newly created/merged chapters, and the modal closes

#### Scenario: Cancelling the preview makes no changes

- **WHEN** the owner closes or cancels the preview modal instead of confirming
- **THEN** no mutation is called and the cookbook's chapters/recipes are unchanged

### Requirement: Title sort normalization

The system SHALL provide a shared, pure title-normalization function used
by both cookbook-level and chapter-level sort actions. Comparison SHALL be
case-insensitive and SHALL ignore a single leading article — `"a "`,
`"an "`, or `"the "` (case-insensitive, requiring at least one trailing
whitespace character before further title text) — when computing sort
order. The full original title (not the normalized key) SHALL be used for
display.

#### Scenario: Case-insensitive comparison

- **WHEN** the cookbook contains recipes titled "banana Bread" and "Apple Pie"
- **THEN** "Apple Pie" sorts before "banana Bread" regardless of the
  original casing of either title

#### Scenario: Leading article is ignored

- **WHEN** the cookbook contains recipes titled "The Best Chili", "A Great Soup", and "An Amazing Cake"
- **THEN** they sort as "An Amazing Cake", "The Best Chili", "A Great Soup" — i.e. by "Amazing Cake", "Best Chili", "Great Soup" respectively, not by their literal first letters

#### Scenario: Title that is only an article is not stripped to empty

- **WHEN** a recipe is titled exactly "The" (no trailing word)
- **THEN** its full original title "The" is used as the sort key, not an empty string

#### Scenario: Article-like word prefix is not mistaken for an article

- **WHEN** the cookbook contains a recipe titled "Apple Pie"
- **THEN** no characters are stripped from "Apple Pie" when computing its sort key, because "Apple" is not the standalone token "a" followed by whitespace

#### Scenario: Multiple internal spaces after an article are normalized

- **WHEN** a recipe is titled "The  Best Chili" (two spaces after "The")
- **THEN** its sort key is computed from "Best Chili" with the leading article and all following whitespace stripped

### Requirement: Sort entire cookbook by recipe title

The system SHALL allow the cookbook owner or an `editor` collaborator to sort all cookbook recipes by title via a "Sort Chapters by Recipe Title" header action positioned next to "Build Chapters by Category". Each chapter and any unchaptered recipes SHALL be sorted independently without changing any recipe's `chapterId`, and the action SHALL require explicit confirmation before executing.

#### Scenario: Sorting a chaptered cookbook sorts each chapter independently

- **WHEN** the owner confirms "Sort Chapters by Recipe Title" on a cookbook with two chapters, each containing recipes in non-alphabetical order
- **THEN** each chapter's recipes are reordered to be alphabetical by title (using the normalization rules above) within that chapter, and each recipe's `chapterId` is unchanged

#### Scenario: Unchaptered recipes are sorted as their own bucket

- **WHEN** the owner confirms "Sort Chapters by Recipe Title" on a cookbook that has chapters and also has recipes with no `chapterId`
- **THEN** the unchaptered recipes are reordered to be alphabetical among themselves, and remain unchaptered (no `chapterId` is assigned to them)

#### Scenario: Sorting a chapter-free cookbook sorts the flat list

- **WHEN** the owner confirms "Sort Chapters by Recipe Title" on a cookbook with zero chapters
- **THEN** all recipes in the cookbook are reordered to be alphabetical by title

#### Scenario: Action requires confirmation

- **WHEN** the owner clicks "Sort Chapters by Recipe Title"
- **THEN** a confirmation prompt is shown describing that this will reorder every chapter's recipes alphabetically, and no reorder mutation is sent until the owner confirms

#### Scenario: Cancelling the confirmation makes no change

- **WHEN** the owner clicks "Sort Chapters by Recipe Title" and then cancels the confirmation prompt
- **THEN** no `reorderRecipes` mutation is sent and recipe order is unchanged

#### Scenario: Non-editor cannot see or trigger the action

- **WHEN** a user without edit access (e.g. a viewer-role collaborator, or a non-collaborator visitor) views the cookbook detail page
- **THEN** the "Sort Chapters by Recipe Title" action is not rendered

### Requirement: Sort single chapter by recipe title

The system SHALL allow the cookbook owner (or a collaborator with edit
access) to sort only one chapter's recipes by title, via a sort icon in
that chapter's header, alongside the existing rename and delete icons. No
other chapter's recipe order, and no recipe's `chapterId`, SHALL be
affected by this action. The action SHALL require explicit confirmation
before executing.

#### Scenario: Sorting one chapter does not affect other chapters

- **WHEN** the owner confirms the sort icon for Chapter A, which has recipes in non-alphabetical order, while Chapter B also has recipes in non-alphabetical order
- **THEN** Chapter A's recipes are reordered to be alphabetical by title, and Chapter B's recipe order is byte-for-byte unchanged

#### Scenario: Sort icon requires confirmation

- **WHEN** the owner clicks the sort icon on a chapter
- **THEN** a confirmation prompt is shown describing that this will reorder that chapter's recipes alphabetically, and no reorder mutation is sent until the owner confirms

#### Scenario: Cancelling the confirmation makes no change

- **WHEN** the owner clicks a chapter's sort icon and then cancels the confirmation prompt
- **THEN** no `reorderRecipes` mutation is sent and recipe order is unchanged

#### Scenario: Sorting a chapter with 0 or 1 recipes is a safe no-op

- **WHEN** the owner confirms the sort icon on a chapter that has zero or one recipe
- **THEN** the action completes without error and recipe order (trivially) is unchanged

#### Scenario: Non-editor cannot see or trigger the action

- **WHEN** a user without edit access views a chapter header
- **THEN** the chapter-level sort icon is not rendered

### Requirement: Performance of recipe title sorting

Title sort actions SHALL reuse the existing `cookbooks.reorderRecipes` mutation so that sorting a typical cookbook completes within the same latency budget as drag-and-drop chapter reordering.

#### Scenario: Latency budget

- **WHEN** "Sort Chapters by Recipe Title" is confirmed on a cookbook of typical size (tens of recipes across a handful of chapters)
- **THEN** the reorder request completes with the same latency characteristics as drag-and-drop chapter reordering by submitting a comparable full-cookbook payload to `reorderRecipes`

### Requirement: Reliability of recipe title sorting

Title sort actions SHALL preserve the exact set of recipe IDs in the cookbook without dropping or duplicating any recipe.

#### Scenario: No recipe is lost or duplicated by a sort

- **WHEN** either cookbook-level or chapter-level sort is confirmed
- **THEN** the set of recipe IDs present in the cookbook after the action is identical (same members, same count) to the set present before the action, changing only ordering within each chapter or unchaptered bucket
