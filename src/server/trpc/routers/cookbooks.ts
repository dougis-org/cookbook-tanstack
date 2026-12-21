import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { Types } from "mongoose";
import { publicProcedure, protectedProcedure, verifiedProcedure, router } from "../init";
import { visibilityFilter, verifyOwnership, objectId, enforceContentLimit, sanitizeRecipePersonalSource, userLookupStages, execChefProcedure, isDuplicateKeyError, resolveSharedByMap, sharedByFor } from "./_helpers";
import { Cookbook, Recipe, Collaborator, Notification } from "@/db/models";
import { ObjectId } from "mongodb";
// Side-effect imports register models needed for Recipe.populate() chains
import "@/db/models/classification";
import "@/db/models/source";
import "@/db/models/meal";
import "@/db/models/course";
import "@/db/models/preparation";
import { canCreatePrivate, type EntitlementTier } from "@/lib/tier-entitlements";
import { getMongoClient } from "@/db";
import { sendEmail } from "@/lib/mail";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pluckIds(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (arr as any[])
    .map((item) => (item?._id ?? item)?.toString())
    .filter((id): id is string => typeof id === "string" && id.length > 0);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pluckItems(arr: unknown): { id: string; name: string }[] {
  if (!Array.isArray(arr)) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (arr as any[])
    .map((item) => {
      const id = (item?._id ?? item)?.toString();
      const name = item?.name;
      if (typeof id !== "string" || id.length === 0 || typeof name !== "string") return null;
      return { id, name: name as string };
    })
    .filter((entry): entry is { id: string; name: string } => entry !== null);
}

/** Build a lookup map from recipe docs keyed by stringified _id. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function indexByStringId(docs: any[]): Map<string, any> {
  return new Map(docs.map((r) => [r._id.toString(), r]));
}

/** Resolve the recipe doc for a stub, or null if not found. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function docFromStub(stub: { recipeId: unknown }, map: Map<string, any>): any | null {
  return map.get(stub.recipeId != null ? String(stub.recipeId) : "") ?? null;
}

function toObjectIds(values: unknown[]): Types.ObjectId[] {
  return values.flatMap((value) => {
    if (value instanceof Types.ObjectId) return [value];
    if (typeof value === "string" && Types.ObjectId.isValid(value)) {
      return [new Types.ObjectId(value)];
    }
    return [];
  });
}

/** Shared cookbook shape fields returned by both byId and printById. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cookbookCoreFields(cb: any) {
  return {
    id: cb._id.toString() as string,
    name: cb.name as string,
    description: (cb.description ?? null) as string | null,
    isPublic: cb.isPublic as boolean,
  };
}

/** Safe accessor for the embedded recipes array on a lean cookbook doc. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getRecipeStubs(cookbook: any): Array<{ recipeId: unknown; orderIndex?: number; chapterId?: unknown }> {
  return Array.isArray(cookbook.recipes) ? cookbook.recipes : [];
}

/** Safe accessor for the embedded chapters array on a lean cookbook doc. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getChapters(cookbook: any): Array<{ _id: unknown; name: string; orderIndex: number }> {
  return Array.isArray(cookbook.chapters) ? cookbook.chapters : [];
}

/** Result of grouping unchaptered recipe stubs by category and merging/creating chapters. */
interface BuildChaptersByCategoryResult {
  chapters: Array<{ _id: unknown; name: string; orderIndex: number }>;
  recipes: Array<{ recipeId: unknown; orderIndex?: number; chapterId?: unknown }>;
  summary: {
    created: Array<{ name: string; recipeCount: number }>;
    merged: Array<{ chapterId: string; name: string; recipeCount: number }>;
  };
}

/**
 * Groups recipe stubs with no `chapterId` by category (looked up via `categoryByRecipeId`,
 * falling back to "Uncategorized"), merging each group into an existing chapter whose name
 * matches case-insensitively/trimmed, or creating a new chapter. Already-chaptered stubs pass
 * through untouched. New chapters are ordered alphabetically after the current max orderIndex.
 * Unchaptered stubs keep their relative order and are assigned fresh sequential orderIndex
 * values continuing after the current max orderIndex across all stubs. Stubs whose recipe has
 * no `categoryByRecipeId` entry (not found, or filtered out by the caller's visibility) are
 * left untouched rather than defaulted to "Uncategorized", to avoid reassigning or leaking
 * information about recipes the caller can't see.
 */
function groupUnchapteredRecipesByCategory(
  chapters: Array<{ _id: unknown; name: string; orderIndex: number }>,
  stubs: Array<{ recipeId: unknown; orderIndex?: number; chapterId?: unknown }>,
  categoryByRecipeId: Map<string, string>,
): BuildChaptersByCategoryResult {
  // `cookbook.recipes` isn't guaranteed to be array-ordered (fetchEditableCookbook doesn't sort
  // it), so sort by orderIndex first to make grouping/reassignment deterministic and consistent
  // with the user-visible ordering, matching fetchCookbookWithOrderedStubs's approach elsewhere.
  const orderedStubs = [...stubs].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
  const chaptered = orderedStubs.filter((s) => s.chapterId != null);
  // A stub with no `categoryByRecipeId` entry means the recipe doc wasn't resolvable (deleted,
  // or invisible to the caller under visibilityFilter). Leave those stubs untouched rather than
  // silently defaulting them to "Uncategorized" and reassigning/exposing them in the summary.
  const unchaptered = orderedStubs.filter((s) => s.chapterId == null && categoryByRecipeId.has(String(s.recipeId)));
  const unresolved = orderedStubs.filter((s) => s.chapterId == null && !categoryByRecipeId.has(String(s.recipeId)));

  const normalize = (name: string) => name.trim().toLowerCase();
  const categoryFor = (recipeId: unknown) => {
    const raw = categoryByRecipeId.get(String(recipeId))?.trim();
    return raw && raw.length > 0 ? raw : "Uncategorized";
  };

  // Group by normalized name so categories differing only by case/whitespace (e.g. "BBQ" vs
  // "bbq") collapse into a single group instead of producing duplicate chapters. The first
  // encountered raw category string is retained as the display name for newly-created chapters.
  const groups = new Map<string, typeof unchaptered>();
  const displayNameByNormalized = new Map<string, string>();
  for (const stub of unchaptered) {
    const category = categoryFor(stub.recipeId);
    const key = normalize(category);
    const list = groups.get(key) ?? [];
    list.push(stub);
    groups.set(key, list);
    if (!displayNameByNormalized.has(key)) displayNameByNormalized.set(key, category);
  }

  // If multiple existing chapters normalize to the same name, prefer the one with the lowest
  // orderIndex so the merge target is deterministic rather than depending on array order.
  const existingByNormalizedName = new Map<string, { _id: unknown; name: string; orderIndex: number }>();
  for (const ch of chapters) {
    const key = normalize(ch.name);
    const current = existingByNormalizedName.get(key);
    if (!current || ch.orderIndex < current.orderIndex) {
      existingByNormalizedName.set(key, ch);
    }
  }
  const maxExistingOrderIndex = chapters.reduce((max, ch) => Math.max(max, ch.orderIndex), -1);

  const created: Array<{ name: string; recipeCount: number }> = [];
  const merged: Array<{ chapterId: string; name: string; recipeCount: number }> = [];
  const newChapters: Array<{ _id: unknown; name: string; orderIndex: number }> = [];
  const chapterIdByNormalizedCategory = new Map<string, unknown>();
  const normalizedCategoriesNeedingNewChapter: string[] = [];

  for (const [normalizedCategory, group] of groups) {
    const existing = existingByNormalizedName.get(normalizedCategory);
    if (existing) {
      chapterIdByNormalizedCategory.set(normalizedCategory, existing._id);
      merged.push({ chapterId: String(existing._id), name: existing.name, recipeCount: group.length });
    } else {
      normalizedCategoriesNeedingNewChapter.push(normalizedCategory);
    }
  }

  normalizedCategoriesNeedingNewChapter.sort((a, b) =>
    displayNameByNormalized.get(a)!.localeCompare(displayNameByNormalized.get(b)!),
  );
  normalizedCategoriesNeedingNewChapter.forEach((normalizedCategory, i) => {
    const newChapterId = new Types.ObjectId();
    const name = displayNameByNormalized.get(normalizedCategory)!;
    const newChapter = { _id: newChapterId, name, orderIndex: maxExistingOrderIndex + 1 + i };
    newChapters.push(newChapter);
    chapterIdByNormalizedCategory.set(normalizedCategory, newChapterId);
    created.push({ name, recipeCount: groups.get(normalizedCategory)!.length });
  });

  // Missing orderIndex defaults to 0 here to match the sort/ordering convention used elsewhere
  // in this file (fetchCookbookWithOrderedStubs), so a legacy stub with no orderIndex is treated
  // consistently as sorting at 0 rather than being invisible to this max computation.
  let nextOrderIndex = stubs.reduce((max, s) => Math.max(max, s.orderIndex ?? 0), -1) + 1;
  const updatedUnchaptered = unchaptered.map((stub) => ({
    recipeId: stub.recipeId,
    orderIndex: nextOrderIndex++,
    chapterId: chapterIdByNormalizedCategory.get(normalize(categoryFor(stub.recipeId))),
  }));

  return {
    chapters: [...chapters, ...newChapters],
    // Chaptered and unresolved stubs pass through as the exact same objects (not rebuilt via
    // recipeStub), so a legacy stub with no orderIndex isn't mutated by this no-op.
    recipes: [...chaptered, ...unresolved, ...updatedUnchaptered],
    summary: { created, merged },
  };
}

/** Transform embedded chapters to the public-facing shape, sorted by orderIndex. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformChapters(cookbook: any): { id: string; name: string; orderIndex: number }[] {
  return getChapters(cookbook)
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((ch) => ({ id: String(ch._id), name: ch.name, orderIndex: ch.orderIndex }));
}

/** Build a recipe stub for $set operations. Pass chapterId to assign a chapter. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function recipeStub(s: { recipeId: unknown; orderIndex?: number }, chapterId?: unknown): { recipeId: unknown; orderIndex: number; chapterId?: unknown } {
  const stub: { recipeId: unknown; orderIndex: number; chapterId?: unknown } = {
    recipeId: s.recipeId,
    orderIndex: s.orderIndex ?? 0,
  };
  if (chapterId !== undefined) stub.chapterId = chapterId;
  return stub;
}

/** Fetch a cookbook's collaborators joined with user names from Better-Auth's `user` collection. */
async function fetchCollaboratorsWithUsers(cookbookId: string) {
  if (!Types.ObjectId.isValid(cookbookId)) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const docs = await Collaborator.aggregate<any>([
    // Explicitly use $eq and wrap in Types.ObjectId to prevent NoSQL injection warnings in static analysis
    { $match: { cookbookId: { $eq: new Types.ObjectId(cookbookId) } } },
    ...userLookupStages('userId', '_user'),
    ...userLookupStages('addedBy', '_addedByUser'),
  ])
  return docs.map((c) => ({
    id: (c._id as Types.ObjectId).toString(),
    userId: (c.userId as Types.ObjectId).toString(),
    name: typeof c._user?.name === 'string' ? (c._user.name as string) : '',
    role: c.role as 'editor' | 'viewer',
    addedAt: c.addedAt as Date,
    addedByName: typeof c._addedByUser?.name === 'string' ? (c._addedByUser.name as string) : null,
    onboarded: (c.onboarded ?? true) as boolean,
  }))
}

/** Verify cookbook ownership without returning the document. */
async function verifyCookbookOwner(cookbookId: string, userId: string): Promise<void> {
  await verifyOwnership(
    async () => (await Cookbook.findById(cookbookId).lean()) as { userId: unknown } | null,
    userId,
    "Cookbook",
  );
}

/** Fetch a cookbook and verify the user has edit access (owner or editor collaborator). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function fetchEditableCookbook(cookbookId: string, userId: string): Promise<any> {
  if (!Types.ObjectId.isValid(userId)) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your cookbook' })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cookbook = (await Cookbook.findById(cookbookId).lean()) as any
  if (!cookbook) throw new TRPCError({ code: 'NOT_FOUND', message: 'Cookbook not found' })
  if (cookbook.userId?.toString() === userId) return cookbook
  const collab = await Collaborator.findOne({ cookbookId, userId: new Types.ObjectId(userId), role: 'editor' }).lean()
  if (!collab) throw new TRPCError({ code: 'FORBIDDEN', message: 'Not your cookbook' })
  return cookbook
}

async function fetchCookbookWithOrderedStubs(
  id: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  visFilter: Record<string, any>,
): Promise<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cookbook: any;
  stubs: Array<{ recipeId: unknown; orderIndex: number; chapterId?: unknown }>;
} | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cookbook = (await Cookbook.findOne({ _id: id, ...visFilter }).lean()) as any;
  if (!cookbook) return null;
  const stubs: Array<{ recipeId: unknown; orderIndex: number; chapterId?: unknown }> = Array.isArray(cookbook.recipes)
    ? [...cookbook.recipes].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
    : [];
  return { cookbook, stubs };
}

export const cookbooksRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docs = await Cookbook.aggregate<any>([
      { $match: visibilityFilter(ctx.user, await ctx.getCollabCookbookIds(), ctx.sharedOwnerIds) },
      { $sort: { name: 1 } },
      {
        $lookup: {
          from: 'collaborators',
          localField: '_id',
          foreignField: 'cookbookId',
          as: '_collabs',
          pipeline: [{ $count: 'n' }],
        },
      },
      { $addFields: { collaboratorCount: { $ifNull: [{ $arrayElemAt: ['$_collabs.n', 0] }, 0] } } },
      { $project: { _collabs: 0 } },
    ])

    const sharedByMap = await resolveSharedByMap(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      docs.map((cb: any) => cb.userId?.toString()).filter(Boolean),
      ctx.sharedOwnerIds,
    )

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return docs.map((cb: any) => ({
      id: cb._id.toString() as string,
      name: cb.name as string,
      description: (cb.description ?? null) as string | null,
      isPublic: cb.isPublic as boolean,
      imageUrl: (cb.imageUrl ?? null) as string | null,
      hiddenByTier: (cb.hiddenByTier ?? false) as boolean,
      recipeCount: Array.isArray(cb.recipes) ? cb.recipes.length : 0,
      chapterCount: Array.isArray(cb.chapters) ? cb.chapters.length : 0,
      userId: cb.userId?.toString() as string,
      collaboratorCount: (cb.collaboratorCount ?? 0) as number,
      sharedBy: sharedByFor(cb.userId?.toString(), sharedByMap),
    }));
  }),

  byId: publicProcedure
    .input(z.object({ id: objectId }))
    .query(async ({ ctx, input }) => {
      const collabCookbookIds = await ctx.getCollabCookbookIds();
      const visFilter = visibilityFilter(ctx.user, collabCookbookIds, ctx.sharedOwnerIds);
      const row = await fetchCookbookWithOrderedStubs(input.id, visFilter);
      if (!row) return null;

      const { cookbook, stubs } = row;
      const recipeVisFilter = visibilityFilter(ctx.user, [], ctx.sharedOwnerIds);

      // Fetch the actual Recipe docs for the ordered stubs
      const recipeIds = toObjectIds(stubs.map((s) => s.recipeId));

      const recipeDocs = await Recipe.find({
        _id: { $in: recipeIds },
        ...recipeVisFilter,
      })
        .populate("classificationId", "name")
        .lean();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cb = cookbook as any;
      // Only the cookbook's own owner or a collaborator on it (viewer or editor —
      // getCollabCookbookIds() doesn't filter by role) gets to see *that an entry
      // exists but is unavailable* (id/orderIndex/chapterId of a recipe they otherwise
      // can't see) — anyone else (including a stranger viewing a public cookbook)
      // gets the old behavior of the entry silently absent, so this never becomes a
      // way to enumerate another owner's private recipe ids via a public cookbook.
      // A viewer-role collaborator does learn this about a cookbook they were
      // deliberately invited to, which is an accepted residual — see design.md
      // Decision 3's "Refinement during implementation" note.
      const isPrivilegedViewer = !!(
        ctx.user &&
        (ctx.user.id === cb.userId?.toString() || collabCookbookIds.includes(input.id))
      );

      // Re-map to preserve orderIndex and chapterId from the stub
      const recipeById = indexByStringId(recipeDocs);
      const sharedByMap = await resolveSharedByMap(
        [
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ...recipeDocs.map((d: any) => d.userId?.toString()),
          cb.userId?.toString(),
        ].filter(Boolean),
        ctx.sharedOwnerIds,
      );
      const recipes = stubs
        .map((stub) => {
          const d = docFromStub(stub, recipeById);
          if (!d) {
            if (!isPrivilegedViewer) return null;
            return { recipeId: String(stub.recipeId), unavailable: true as const, orderIndex: stub.orderIndex, chapterId: stub.chapterId != null ? String(stub.chapterId) : (null as string | null) };
          }
          const stubRes = {
            id: d._id.toString() as string,
            userId: d.userId?.toString() as string,
            name: d.name as string,
            imageUrl: (d.imageUrl ?? null) as string | null,
            prepTime: (d.prepTime ?? null) as number | null,
            cookTime: (d.cookTime ?? null) as number | null,
            servings: (d.servings ?? null) as number | null,
            personalSourceName: d.personalSourceName,
            classificationName:
              (d.classificationId as { name?: string } | null)?.name ??
              (null as string | null),
            orderIndex: stub.orderIndex,
            chapterId: stub.chapterId != null ? String(stub.chapterId) : (null as string | null),
            sharedBy: sharedByFor(d.userId?.toString(), sharedByMap),
          };
          sanitizeRecipePersonalSource(stubRes, ctx.user?.id);
          delete (stubRes as any).userId;
          return stubRes;
        })
        .filter((r): r is NonNullable<typeof r> => r !== null)

      const chapters = transformChapters(cb);

      const collaborators = await fetchCollaboratorsWithUsers(input.id)

      return {
        ...cookbookCoreFields(cb),
        imageUrl: (cb.imageUrl ?? null) as string | null,
        hiddenByTier: (cb.hiddenByTier ?? false) as boolean,
        userId: cb.userId?.toString() as string,
        createdAt: cb.createdAt as Date,
        updatedAt: cb.updatedAt as Date,
        recipes,
        chapters,
        collaborators,
        collaboratorCount: collaborators.length,
        sharedBy: sharedByFor(cb.userId?.toString(), sharedByMap),
      };
    }),

  printById: publicProcedure
    .input(z.object({ id: objectId }))
    .query(async ({ ctx, input }) => {
      const collabCookbookIds = await ctx.getCollabCookbookIds();
      // Deliberately excludes ctx.sharedOwnerIds at BOTH the cookbook level and the
      // recipe-stub level (design.md Decision 3 / spec "The print route excludes
      // cross-owner entries"), until #669 defines print-view attribution. Threading
      // it only into the cookbook-level filter would let a grantee open a shared
      // owner's cookbook for print while every recipe in it is excluded by the
      // recipe-level filter below — an empty-looking print view with no indication
      // anything was withheld, which is worse than the pre-existing "not found"
      // behavior for a shared owner's own cookbook. So this endpoint's visibility of
      // shared content stays exactly where it was before this change: unreachable.
      const visFilter = visibilityFilter(ctx.user, collabCookbookIds);
      const row = await fetchCookbookWithOrderedStubs(input.id, visFilter);
      if (!row) return null;

      const { cookbook, stubs } = row;
      const recipeIds = toObjectIds(stubs.map((s) => s.recipeId));
      const recipeVisFilter = visibilityFilter(ctx.user, collabCookbookIds);

      const recipeDocs = await Recipe.find({
        _id: { $in: recipeIds },
        ...recipeVisFilter,
      })
        .populate("classificationId", "name")
        .populate("sourceId", "name url")
        .populate("mealIds", "name")
        .populate("courseIds", "name")
        .populate("preparationIds", "name")
        .lean();

      const isAuthorized = !!(
        ctx.user &&
        (ctx.user.id === cookbook.userId?.toString() ||
          collabCookbookIds.includes(input.id))
      );
      const collaborators = isAuthorized
        ? await fetchCollaboratorsWithUsers(input.id)
        : [];

      const hasCollabs = isAuthorized
        ? collaborators.length > 0
        : !!(await Collaborator.exists({ cookbookId: { $eq: new Types.ObjectId(input.id) } }));

      const userIdsToLookup = new Set<string>();
      if (cookbook.userId && Types.ObjectId.isValid(cookbook.userId.toString())) {
        userIdsToLookup.add(cookbook.userId.toString());
      }
      if (hasCollabs) {
        for (const r of recipeDocs) {
          const uId = r.userId?.toString();
          if (uId && Types.ObjectId.isValid(uId)) {
            userIdsToLookup.add(uId);
          }
        }
      }

      let ownerName = "";
      const userNameMap = new Map<string, string>();
      if (userIdsToLookup.size > 0) {
        const users = await getMongoClient()
          .db()
          .collection("user")
          .find({ _id: { $in: Array.from(userIdsToLookup).map((id) => new ObjectId(id)) } })
          .project({ _id: 1, name: 1 })
          .toArray();
        for (const u of users) {
          if (u._id && typeof u.name === "string") {
            userNameMap.set(u._id.toString(), u.name);
          }
        }
        if (cookbook.userId) {
          ownerName = userNameMap.get(cookbook.userId.toString()) ?? "";
        }
      }

      const recipeById = indexByStringId(recipeDocs);

      const recipes = stubs
        .map((stub) => {
          const d = docFromStub(stub, recipeById);
          if (!d) return null;
          const cls = d.classificationId as { _id?: unknown; name?: string } | null;
          const src = d.sourceId as { _id?: unknown; name?: string; url?: string } | null;
          const userIdStr = d.userId?.toString();
          const addedByName = (hasCollabs && userIdStr) ? (userNameMap.get(userIdStr) ?? null) : null;
          const stubRes = {
            id: d._id.toString() as string,
            name: d.name as string,
            userId: d.userId?.toString() as string,
            addedByName: addedByName as string | null,
            ingredients: (d.ingredients ?? null) as string | null,
            instructions: (d.instructions ?? null) as string | null,
            notes: (d.notes ?? null) as string | null,
            prepTime: (d.prepTime ?? null) as number | null,
            cookTime: (d.cookTime ?? null) as number | null,
            servings: (d.servings ?? null) as number | null,
            difficulty: (d.difficulty ?? null) as 'easy' | 'medium' | 'hard' | null,
            personalSourceName: d.personalSourceName,
            sourceId: src?._id != null ? String(src._id) : (null as string | null),
            classificationId: cls?._id != null ? String(cls._id) : (null as string | null),
            classificationName: (cls?.name ?? null) as string | null,
            sourceName: (src?.name ?? null) as string | null,
            sourceUrl: (src?.url ?? null) as string | null,
            dateAdded: (d.dateAdded ?? null) as Date | null,
            calories: (d.calories ?? null) as number | null,
            fat: (d.fat ?? null) as number | null,
            cholesterol: (d.cholesterol ?? null) as number | null,
            sodium: (d.sodium ?? null) as number | null,
            protein: (d.protein ?? null) as number | null,
            imageUrl: (d.imageUrl ?? null) as string | null,
            isPublic: d.isPublic as boolean,
            mealIds: pluckIds(d.mealIds),
            courseIds: pluckIds(d.courseIds),
            preparationIds: pluckIds(d.preparationIds),
            meals: pluckItems(d.mealIds),
            courses: pluckItems(d.courseIds),
            preparations: pluckItems(d.preparationIds),
            createdAt: d.createdAt as Date,
            updatedAt: d.updatedAt as Date,
            orderIndex: stub.orderIndex,
            chapterId: stub.chapterId != null ? String(stub.chapterId) : (null as string | null),
          };
          sanitizeRecipePersonalSource(stubRes, ctx.user?.id);
          return stubRes;
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cb = cookbook as any;
      const chapters = transformChapters(cb);

      return {
        ...cookbookCoreFields(cb),
        ownerName,
        collaborators,
        recipes,
        chapters,
      };
    }),

  create: verifiedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(255),
        description: z.string().max(500).optional(),
        isPublic: z.boolean().default(true),
        imageUrl: z.string().url().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await enforceContentLimit(ctx.user.id, ctx.user.tier ?? undefined, ctx.user.isAdmin ?? false, "cookbooks");
      let isPublic = input.isPublic;
      if (!ctx.user.isAdmin && !canCreatePrivate(ctx.user.tier as EntitlementTier)) {
        isPublic = true;
      }

      const cookbook = await new Cookbook({
        userId: ctx.user.id,
        name: input.name,
        description: input.description ?? null,
        isPublic,
        imageUrl: input.imageUrl ?? null,
        recipes: [],
        chapters: [],
      }).save();
      return {
        ...cookbook.toObject({ virtuals: true }),
        userId: cookbook.userId?.toString(),
      };
    }),

  update: verifiedProcedure
    .input(
      z
        .object({
          id: objectId,
          name: z.string().min(1).max(255).optional(),
          description: z.string().max(500).optional(),
          isPublic: z.boolean().optional(),
          imageUrl: z.string().url().optional(),
        })
        .refine(
          (data) => {
            const { id: _, ...rest } = data;
            return Object.keys(rest).length > 0;
          },
          { message: "At least one field to update must be provided" },
        ),
    )
    .mutation(async ({ ctx, input }) => {
      await verifyCookbookOwner(input.id, ctx.user.id);

      if (
        input.isPublic === false &&
        !ctx.user.isAdmin &&
        !canCreatePrivate(ctx.user.tier as EntitlementTier)
      ) {
        throw new TRPCError({
          code: "PAYMENT_REQUIRED",
          message: "Your current tier does not support private cookbooks.",
          cause: { type: 'tier-wall', reason: 'private-content' },
        });
      }

      const { id, ...data } = input;
      const updated = await Cookbook.findByIdAndUpdate(
        id,
        { $set: data },
        { returnDocument: "after" },
      ).lean();
      return updated ? { ...updated, id: updated._id.toString() } : null;
    }),

  delete: verifiedProcedure
    .input(z.object({ id: objectId }))
    .mutation(async ({ ctx, input }) => {
      await verifyCookbookOwner(input.id, ctx.user.id);
      await Cookbook.findByIdAndDelete(input.id);
      return { success: true };
    }),

  addCollaborator: execChefProcedure
    .input(z.object({
      cookbookId: objectId,
      userId: objectId,
      role: z.enum(['editor', 'viewer']),
    }))
    .mutation(async ({ ctx, input }) => {
      const cookbookDoc = await Cookbook.findById(input.cookbookId).lean();
      if (!cookbookDoc) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Cookbook not found' })
      }
      if (cookbookDoc.userId?.toString() !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not your cookbook',
        });
      }
      const cookbookTitle = cookbookDoc.name;

      if (input.userId === ctx.user.id) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cannot invite yourself as a collaborator' })
      }

      const targetUser = await getMongoClient().db().collection('user').findOne(
        { _id: { $eq: new ObjectId(String(input.userId)) } },
        { projection: { _id: 1, email: 1, name: 1 } },
      )
      if (!targetUser) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
      }

      try {
        await new Collaborator({
          cookbookId: input.cookbookId,
          userId: input.userId,
          role: input.role,
          addedAt: new Date(),
          addedBy: ctx.user.id,
        }).save()

        // Create in-app notification
        await new Notification({
          userId: input.userId,
          senderId: ctx.user.id,
          type: 'collaboration_invited',
          data: {
            cookbookId: input.cookbookId,
            cookbookTitle,
          },
        }).save();

        // Send email asynchronously (fire-and-forget)
        if (typeof targetUser.email === 'string') {
          const escapeHtml = (str: string): string => {
            return str
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .replace(/"/g, "&quot;")
              .replace(/'/g, "&#039;");
          };
          let cleanBaseUrl = process.env.APP_PRIMARY_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000";
          try {
            cleanBaseUrl = new URL(cleanBaseUrl).origin;
          } catch {
            cleanBaseUrl = cleanBaseUrl.replace(/\/+$/, "");
          }
          const directLink = `${cleanBaseUrl}/cookbooks/${input.cookbookId}`;
          const inviterName = ctx.user.name || "A user";
          const sanitizedInviterName = inviterName.replace(/[\r\n]+/g, " ");
          const sanitizedCookbookTitle = cookbookTitle.replace(/[\r\n]+/g, " ");
          const escapedInviterName = escapeHtml(sanitizedInviterName);
          const escapedCookbookTitle = escapeHtml(sanitizedCookbookTitle);
          const subject = `You've been invited to collaborate on ${sanitizedCookbookTitle}`;
          const text = `${sanitizedInviterName} has invited you to collaborate on the cookbook "${sanitizedCookbookTitle}" as a ${input.role}.\n\nView it here: ${directLink}`;
          const html = `<p><strong>${escapedInviterName}</strong> has invited you to collaborate on the cookbook <strong>"${escapedCookbookTitle}"</strong> as a ${input.role}.</p><p><a href="${directLink}">Click here to view the cookbook</a></p>`;

          void sendEmail({
            to: targetUser.email,
            subject,
            text,
            html,
          }).catch((err) => {
            console.error("Failed to send collaboration invite email asynchronously:", err);
          });
        }
      } catch (err: unknown) {
        if (isDuplicateKeyError(err)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'User is already a collaborator' })
        }
        throw err
      }

      return { success: true }
    }),

  removeCollaborator: execChefProcedure
    .input(z.object({ cookbookId: objectId, userId: objectId }))
    .mutation(async ({ ctx, input }) => {
      const cookbookDoc = await Cookbook.findById(input.cookbookId).lean();
      if (!cookbookDoc) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Cookbook not found' })
      }
      if (cookbookDoc.userId?.toString() !== ctx.user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not your cookbook',
        });
      }
      const cookbookTitle = cookbookDoc.name;

      const deleteResult = await Collaborator.deleteOne({
        cookbookId: { $eq: input.cookbookId },
        userId: { $eq: input.userId },
      })

      if (deleteResult.deletedCount > 0) {
        // Create in-app notification for the removed collaborator
        await new Notification({
          userId: input.userId,
          senderId: ctx.user.id,
          type: 'collaboration_removed',
          data: {
            cookbookId: input.cookbookId,
            cookbookTitle,
          },
        }).save();
      }

      return { success: true }
    }),

  myCollaborations: protectedProcedure.query(async ({ ctx }) => {
    if (!Types.ObjectId.isValid(ctx.user.id)) return []
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const docs = await Collaborator.aggregate<any>([
      { $match: { userId: new Types.ObjectId(ctx.user.id) } },
      {
        $lookup: {
          from: 'cookbooks',
          localField: 'cookbookId',
          foreignField: '_id',
          as: '_cookbook',
        },
      },
      { $unwind: '$_cookbook' },
      { $match: { '_cookbook.hiddenByTier': { $ne: true } } },
    ])

    return docs.map((d) => ({
      id: (d.cookbookId as Types.ObjectId).toString(),
      name: typeof d._cookbook?.name === 'string' ? (d._cookbook.name as string) : '',
      role: d.role as 'editor' | 'viewer',
    }))
  }),

  addRecipe: verifiedProcedure
    .input(z.object({ cookbookId: objectId, recipeId: objectId, chapterId: objectId.optional() }))
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);

      const recipeVisFilter = visibilityFilter(ctx.user, [], ctx.sharedOwnerIds);
      const accessible = await Recipe.findOne({
        _id: input.recipeId,
        ...recipeVisFilter,
      })
        .select("_id name")
        .lean();
      if (!accessible) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Recipe not found" });
      }

      const chapters = getChapters(cookbook);
      const hasChapters = chapters.length > 0;

      if (hasChapters) {
        if (!input.chapterId) throw new TRPCError({ code: "BAD_REQUEST", message: "chapterId is required when the cookbook has chapters" });
        if (!chapters.some((ch) => String(ch._id) === input.chapterId)) throw new TRPCError({ code: "BAD_REQUEST", message: "Chapter not found in cookbook" });
      }

      // Check for duplicate, then push with next orderIndex
      const recipes = getRecipeStubs(cookbook);
      const alreadyIn = recipes.some(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (r: any) => r.recipeId?.toString() === input.recipeId,
      );
      if (!alreadyIn) {
        const newEntry: { recipeId: string; orderIndex: number; chapterId?: string } = {
          recipeId: input.recipeId,
          orderIndex: recipes.length,
        };
        if (hasChapters && input.chapterId) {
          newEntry.chapterId = input.chapterId;
        }
        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $push: { recipes: newEntry },
        });

        // Trigger notification if editor collaborator adds recipe
        if (cookbook.userId?.toString() !== ctx.user.id) {
          await new Notification({
            userId: cookbook.userId,
            senderId: ctx.user.id,
            type: 'recipe_added',
            data: {
              cookbookId: input.cookbookId,
              cookbookTitle: cookbook.name,
              recipeId: input.recipeId,
              recipeTitle: accessible.name,
            },
          }).save();
        }
      }

      return { success: true };
    }),

  removeRecipe: verifiedProcedure
    .input(z.object({ cookbookId: objectId, recipeId: objectId }))
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);
      
      const recipeDoc = await Recipe.findById(input.recipeId).select("name").lean();
      const recipeTitle = recipeDoc ? recipeDoc.name : "a recipe";

      await Cookbook.findByIdAndUpdate(input.cookbookId, {
        $pull: { recipes: { recipeId: input.recipeId } },
      });

      // Trigger notification if editor collaborator removes recipe
      if (cookbook.userId?.toString() !== ctx.user.id) {
        await new Notification({
          userId: cookbook.userId,
          senderId: ctx.user.id,
          type: 'recipe_removed',
          data: {
            cookbookId: input.cookbookId,
            cookbookTitle: cookbook.name,
            recipeId: input.recipeId,
            recipeTitle,
          },
        }).save();
      }

      return { success: true };
    }),

  reorderRecipes: verifiedProcedure
    .input(
      z
        .object({
          cookbookId: objectId,
          // Structured chapter-aware format: full state replacement per chapter
          chapters: z
            .array(
              z.object({
                chapterId: objectId,
                recipeIds: z.array(objectId),
              }),
            )
            .optional(),
          // Flat format: handles global reordering, chapter-free cookbooks, and chapter-scoped relative reordering
          recipeIds: z
            .array(objectId)
            .min(1)
            .refine((ids) => new Set(ids).size === ids.length, {
              message: "Duplicate recipe IDs in reorder list",
            })
            .optional(),
        })
        .refine((data) => (data.chapters !== undefined) !== (data.recipeIds !== undefined), {
          message: "Provide exactly one of 'chapters' or 'recipeIds'",
        }),
    )
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);
      const existingStubs = getRecipeStubs(cookbook);

      if (input.chapters !== undefined) {
        // Chapter-aware reorder: rebuild from chapter groups
        const chapters = getChapters(cookbook);
        if (chapters.length === 0) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot use chapters format on a cookbook with no chapters" });
        }
        const validChapterIds = new Set(chapters.map((ch) => String(ch._id)));
        const invalidChapter = input.chapters.find((ch) => !validChapterIds.has(ch.chapterId));
        if (invalidChapter) {
          throw new TRPCError({ code: "BAD_REQUEST", message: `Chapter ${invalidChapter.chapterId} does not belong to this cookbook` });
        }

        const stubByRecipeId = new Map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          existingStubs.map((s: any) => [String(s.recipeId), s]),
        );

        // Validate: unique IDs, no unknown IDs, all existing included
        const incomingIds = input.chapters.flatMap((ch) => ch.recipeIds);
        const uniqueIncoming = new Set(incomingIds);
        if (uniqueIncoming.size !== incomingIds.length || uniqueIncoming.size !== stubByRecipeId.size || [...uniqueIncoming].some((id) => !stubByRecipeId.has(id))) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Reorder request must contain all existing recipe IDs exactly once" });
        }

        const updatedRecipes: Array<{ recipeId: unknown; orderIndex: number; chapterId?: unknown }> = [];
        let globalIndex = 0;
        for (const chapter of input.chapters) {
          for (const recipeId of chapter.recipeIds) {
            updatedRecipes.push({
              recipeId: stubByRecipeId.get(recipeId)?.recipeId ?? recipeId,
              orderIndex: globalIndex++,
              chapterId: new Types.ObjectId(chapter.chapterId),
            });
          }
        }

        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $set: { recipes: updatedRecipes },
        });
      } else if (input.recipeIds !== undefined) {
        // Legacy flat reorder: update orderIndex values only
        const updatedRecipes = existingStubs.map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (stub: any) => {
            const newIndex = input.recipeIds!.indexOf(stub.recipeId?.toString() ?? "");
            return {
              recipeId: stub.recipeId,
              orderIndex: newIndex >= 0 ? newIndex : (stub.orderIndex ?? 0),
              ...(stub.chapterId != null ? { chapterId: stub.chapterId } : {}),
            };
          },
        );

        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $set: { recipes: updatedRecipes },
        });
      }

      return { success: true };
    }),

  createChapter: verifiedProcedure
    .input(z.object({ cookbookId: objectId }))
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);
      const chapters = getChapters(cookbook);
      const isFirstChapter = chapters.length === 0;
      const newChapterId = new Types.ObjectId();
      const maxOrderIndex = chapters.reduce((max, ch) => Math.max(max, ch.orderIndex), -1);
      const newChapter = {
        _id: newChapterId,
        name: `Chapter ${chapters.length + 1}`,
        orderIndex: maxOrderIndex + 1,
      };

      if (isFirstChapter) {
        // Migrate all existing unchaptered recipes to this new chapter atomically
        const existingStubs = getRecipeStubs(cookbook);
        const migratedRecipes = existingStubs.map((s) => recipeStub(s, newChapterId));
        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $push: { chapters: newChapter },
          $set: { recipes: migratedRecipes },
        });
      } else {
        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $push: { chapters: newChapter },
        });
      }

      return { success: true, chapterId: newChapterId.toString() };
    }),

  renameChapter: verifiedProcedure
    .input(z.object({ cookbookId: objectId, chapterId: objectId, name: z.string().min(1).max(255) }))
    .mutation(async ({ ctx, input }) => {
      await fetchEditableCookbook(input.cookbookId, ctx.user.id);

      const updated = await Cookbook.findOneAndUpdate(
        { _id: input.cookbookId, "chapters._id": input.chapterId },
        { $set: { "chapters.$.name": input.name } },
      );

      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Chapter not found" });
      }

      return { success: true };
    }),

  deleteChapter: verifiedProcedure
    .input(z.object({ cookbookId: objectId, chapterId: objectId }))
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);
      const chapters = getChapters(cookbook);
      const chapterExists = chapters.some((ch) => String(ch._id) === input.chapterId);
      if (!chapterExists) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Chapter not found" });
      }

      const remainingChapters = chapters
        .filter((ch) => String(ch._id) !== input.chapterId)
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((ch, i) => ({ ...ch, orderIndex: i }));

      const existingStubs = getRecipeStubs(cookbook);

      if (remainingChapters.length === 0) {
        // Deleting the last chapter — clear chapterId from all recipes
        const clearedRecipes = existingStubs.map((s) => recipeStub(s));
        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $set: { chapters: [], recipes: clearedRecipes },
        });
      } else {
        // Reassign recipes from deleted chapter to the first remaining chapter
        const targetChapterId = remainingChapters[0]._id;
        const updatedRecipes = existingStubs.map((s) =>
          String(s.chapterId) === input.chapterId
            ? recipeStub(s, targetChapterId)
            : recipeStub(s, s.chapterId),
        );
        await Cookbook.findByIdAndUpdate(input.cookbookId, {
          $set: { chapters: remainingChapters, recipes: updatedRecipes },
        });
      }

      return { success: true };
    }),

  reorderChapters: verifiedProcedure
    .input(
      z.object({
        cookbookId: objectId,
        chapterIds: z.array(objectId).min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);
      const chapters = getChapters(cookbook);
      const existingIds = new Set(chapters.map((ch) => String(ch._id)));
      if (new Set(input.chapterIds).size !== chapters.length || input.chapterIds.some((id) => !existingIds.has(id))) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "chapterIds must be a permutation of the cookbook's chapter IDs" });
      }

      const updatedChapters = chapters.map((ch) => ({
        _id: ch._id,
        name: ch.name,
        orderIndex: input.chapterIds.indexOf(String(ch._id)),
      }));

      await Cookbook.findByIdAndUpdate(input.cookbookId, {
        $set: { chapters: updatedChapters },
      });

      return { success: true };
    }),

  buildChaptersByCategory: verifiedProcedure
    .input(z.object({ cookbookId: objectId, dryRun: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const cookbook = await fetchEditableCookbook(input.cookbookId, ctx.user.id);
      const chapters = getChapters(cookbook);
      const stubs = getRecipeStubs(cookbook);
      const unchapteredRecipeIds = stubs.filter((s) => s.chapterId == null).map((s) => s.recipeId);

      const categoryByRecipeId = new Map<string, string>();
      if (unchapteredRecipeIds.length > 0) {
        const recipeVisFilter = visibilityFilter(ctx.user, [], ctx.sharedOwnerIds);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const recipeDocs = await Recipe.find({ _id: { $in: toObjectIds(unchapteredRecipeIds) }, ...recipeVisFilter })
          .select("classificationId")
          .populate("classificationId", "name")
          .lean<any[]>();
        for (const doc of recipeDocs) {
          const cls = doc.classificationId as { name?: string } | null;
          categoryByRecipeId.set(String(doc._id), cls?.name ?? "Uncategorized");
        }
      }

      const result = groupUnchapteredRecipesByCategory(chapters, stubs, categoryByRecipeId);
      const isNoOp = result.summary.created.length === 0 && result.summary.merged.length === 0;

      if (input.dryRun || isNoOp) {
        return { summary: result.summary };
      }

      await Cookbook.findByIdAndUpdate(input.cookbookId, {
        $set: { chapters: result.chapters, recipes: result.recipes },
      });

      return { summary: result.summary };
    }),

  onboardCollaborator: protectedProcedure
    .input(
      z.object({
        cookbookId: objectId,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Validate ctx.user.id; input.cookbookId is validated by input schema
      if (!Types.ObjectId.isValid(ctx.user.id)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid user ID in session context" });
      }

      // Atomic update reduces DB round-trips; cast inputs to String to prevent NoSQL operator injection flags
      const result = await Collaborator.updateOne(
        {
          cookbookId: { $eq: new Types.ObjectId(String(input.cookbookId)) },
          userId: { $eq: new Types.ObjectId(String(ctx.user.id)) },
        },
        {
          $set: { onboarded: true }
        }
      );

      if (result.matchedCount === 0) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a collaborator on this cookbook",
        });
      }

      return { success: true };
    }),
});
