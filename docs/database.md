# Database

CookBook uses MongoDB 8 with Mongoose ODM for type-safe database access.

## Quick Start

```bash
docker compose up -d     # Start MongoDB (or set MONGODB_URI to Atlas SRV string)
npm run db:seed          # Seed taxonomy data (idempotent)
npm run db:connect       # Verify connection is reachable
```

To use MongoDB Atlas instead of Docker, set `MONGODB_URI` in `.env.local` to your Atlas SRV connection string. No other code changes needed.

### Upgrading a local MongoDB 7 volume

MongoDB 8 does not start on a data volume created by MongoDB 7 (`Invalid feature compatibility version value '7.0'`). To keep your local data, run it once on 8.0 first:

```bash
sed 's/mongo:8$/mongo:8.0/' docker-compose.yml | docker compose -f - up -d --wait mongodb
# Waits up to 60 seconds for a primary, and starts MongoDB 8 only if the update succeeds.
docker exec cookbook-mongodb mongosh --quiet --eval '
  for (let i = 0; i < 60 && !db.hello().isWritablePrimary; i++) sleep(1000);
  db.adminCommand({ setFeatureCompatibilityVersion: "8.0", confirm: true });
' && docker compose up -d
```

If you do not need the data, run `docker compose down -v` (this deletes it), then follow the Quick Start.

## Collections Overview

Fourteen collections organized into four groups:

### Core Collections

| Collection | Purpose |
|------------|---------|
| `recipes` | Recipe content, nutrition, taxonomy references |
| `classifications` | Recipe classifications (e.g., cuisine type) |
| `sources` | Recipe sources (books, websites, etc.) |
| `cookbooks` | User-curated recipe collections |

### Taxonomy Collections

| Collection | Purpose |
|------------|---------|
| `meals` | Meal types (Breakfast, Lunch, Dinner, etc.) |
| `courses` | Course types (Appetizer, Main Course, Dessert, etc.) |
| `preparations` | Preparation methods (Baked, Grilled, Steamed, etc.) |

All taxonomy collections share the same structure: `_id` (ObjectId), `name`, `description`, `slug` (unique), `createdAt`, `updatedAt`. Slugs enable URL-friendly lookups.

### Auth Collections (Better-Auth managed)

| Collection | Purpose |
|------------|---------|
| `user` | User accounts (managed by Better-Auth + username plugin) |
| `session` | Active user sessions with expiry |
| `account` | OAuth / credential account links |
| `verification` | Email verification tokens |

#### Print preference fields on `user`

Each print element (`printCategory`, `printDifficulty`, `printServings`, `printPrepTime`, `printCookTime`) has a placement of `header`, `footer` or `none`. `printElementOrder` is an optional comma-separated string holding all five keys exactly once, for example `printServings,printPrepTime,printCookTime,printDifficulty,printCategory`. It sets the order within the header line and the footer row, and footer position sets left, center and right alignment. It has no stored default: when absent or malformed, `resolvePrintOrder` (`src/lib/printPreferences.ts`) falls back to Prep, Cook, Servings, Difficulty, Category. Writes are validated strictly in `src/lib/auth.ts` (must be a permutation of the five keys).

`printShowImage` (boolean, default `false`, shown in settings as "Recipe Image") opts in to printing the recipe photo. Unlike the section toggles it resolves opt-in: only a stored `true` turns it on, so missing or non-boolean values print no image. When on, the image prints as a fixed-height (6.5cm), center-cropped row directly below the title on single-recipe and cookbook print; the screen header image is hidden in print.

### Social Collections

| Collection | Purpose |
|------------|---------|
| `recipelikes` | Recipe favorites — compound unique index on `(userId, recipeId)` |
| `recipenotes` | Private per-user notes on a recipe — compound unique index on `(userId, recipeId)` |
| `library-shares` | Account-wide read-sharing grants (owner → recipient) — compound unique index on `(ownerId, recipientId)` |

#### recipenotes

Stores one private markdown note per `(userId, recipeId)` pair.

| Field | Type | Notes |
|-------|------|-------|
| `userId` | ObjectId | ref: `user` — required |
| `recipeId` | ObjectId | ref: `recipes` — required |
| `body` | string | maxlength 10000, trimmed on save — required |
| `createdAt` | Date | auto-managed by `timestamps: true` |
| `updatedAt` | Date | auto-managed by `timestamps: true` |

**Index:** compound unique `(userId, recipeId)` — enforced at the database layer, so duplicate notes for the same user+recipe are rejected with MongoDB error code `11000`.

**Tier gate:** access is enforced at the API layer (`hasAtLeastTier(user, 'sous-chef')`). No visibility flag is stored on the document. Downgraded users retain their stored notes but are denied access until they re-upgrade.

#### library-shares

Stores one account-wide read-sharing grant per `(ownerId, recipientId)` pair — the recipient may view everything the owner owns, subject to the owner currently holding the Executive Chef tier.

| Field | Type | Notes |
|-------|------|-------|
| `ownerId` | ObjectId | ref: `user` — required |
| `recipientId` | ObjectId | ref: `user` — required |
| `addedAt` | Date | defaults to creation time |
| `addedBy` | ObjectId | ref: `user` — required |

**Indexes:** `ownerId`, `recipientId`, and a compound unique index on `(ownerId, recipientId)` — enforced at the database layer, so a duplicate grant for the same owner+recipient pair is rejected with MongoDB error code `11000`.

**Tier gate:** unlike `recipenotes`, grants are never deleted or reconciled when the owner's tier changes. Eligibility is resolved live on every request (`ctx.sharedOwnerIds` in `src/server/trpc/context.ts`, joined against the owner's current tier) — a downgraded owner's shares simply stop resolving, and a re-upgrade restores them with no re-grant needed. Failures in that lookup fail closed (no shared content exposed), unlike most other tier-driven request context resolution in this codebase.

## Document Design

### Recipe Document

Recipes embed taxonomy references as ObjectId arrays, replacing the old junction tables:

```typescript
{
  _id: ObjectId,
  userId: ObjectId,          // ref: User
  name: string,
  ingredients: string,
  instructions: string,
  notes: string,
  servings: number,
  prepTime: number,          // minutes
  cookTime: number,          // minutes
  difficulty: 'easy' | 'medium' | 'hard',
  sourceId: ObjectId,        // ref: Source
  classificationId: ObjectId, // ref: Classification
  dateAdded: Date,
  calories: number,
  fat: number,
  cholesterol: number,
  sodium: number,
  protein: number,
  imageUrl: string,
  isPublic: boolean,
  marked: boolean,
  hiddenByTier: boolean,       // true when owner's tier drops below recipe limit
  pendingVerification: boolean, // true while owner's email is unverified; excludes from public listings
  mealIds: ObjectId[],       // ref: Meal (replaces recipe_meals junction)
  courseIds: ObjectId[],     // ref: Course (replaces recipe_courses junction)
  preparationIds: ObjectId[], // ref: Preparation (replaces recipe_preparations junction)
  createdAt: Date,
  updatedAt: Date,
}
```

### Cookbook Document

Cookbooks embed recipe entries with ordering, replacing the old `cookbook_recipes` junction table:

```typescript
{
  _id: ObjectId,
  userId: ObjectId,
  name: string,
  description: string,
  isPublic: boolean,
  imageUrl: string,
  recipes: [               // replaces cookbook_recipes junction table
    { recipeId: ObjectId, orderIndex: number }
  ],
  createdAt: Date,
  updatedAt: Date,
}
```

## Connection

`src/db/index.ts` is the Mongoose connection singleton:

- Reads `MONGODB_URI` from environment; throws if missing
- Calls `mongoose.set('strict', true)` globally before connecting
- Exports `getMongoClient()` → `mongoose.connection.getClient()` for Better-Auth's native MongoDB adapter
- Connection is initiated once when the module is first imported

## Models

All Mongoose models live in `src/db/models/`:

```
src/db/models/
├── columns.ts          # Shared helpers (ObjectIdType)
├── verification.ts
├── classification.ts
├── source.ts
├── meal.ts
├── course.ts
├── preparation.ts
├── recipe.ts
├── cookbook.ts
├── recipe-like.ts
├── library-share.ts
└── index.ts            # Barrel export of all models
```

All models use `timestamps: true` in Mongoose schema options (auto-manages `createdAt` / `updatedAt`) except `RecipeLike` which only has `createdAt`.

## Seeds

`src/db/seeds/` contains idempotent seed scripts for taxonomy data. Each entry is upserted by `slug`:

```bash
npm run db:seed   # runs src/db/seeds/index.ts via tsx
```

Seeds connect to MongoDB using `MONGODB_URI` and disconnect when finished.

## Testing

Integration tests use `mongodb-memory-server` for in-process isolation — no Docker required for `npm run test`. The global setup in `src/test-helpers/db-global-setup.ts` starts the in-memory server, connects Mongoose, and sets `MONGODB_URI` before any tests run.
