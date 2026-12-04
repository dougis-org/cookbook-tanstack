/**
 * Test helper for seeding users via MongoDB.
 * Creates user documents directly in the BetterAuth "user" collection.
 * Uses the Mongoose connection to ensure we're on the same database as tests.
 */
import mongoose, { Types } from "mongoose";
import { type UserTier } from "@/types/user";
import { type CleanupTracker } from "@/test-helpers/cleanup";
import { makeRecipe, makeCookbook } from "@/test-helpers/factories";
import { uniqueId, uniqueName } from "@/test-helpers/unique";

/**
 * Create a new test user in the BetterAuth user collection.
 * Returns the created user object with id as a hex string.
 *
 * Pass the file's cleanup tracker (`track`) so the user is deleted by
 * `track.cleanup()`; without it the caller owns cleanup. The same optional
 * `track` parameter exists on every seeder below.
 */
export async function seedUserWithBetterAuth(track?: CleanupTracker) {
  const suffix = uniqueId(); // random + counter: never collides across parallel workers sharing one DB
  const userId = new Types.ObjectId();
  const email = `user-${suffix}@recipe.test`;
  const now = new Date();

  // Ensure Mongoose connection is ready
  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB connection not ready");
  }

  // Use the active Mongoose connection database directly to ensure test writes/read use the same database.
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection has no active database");
  }

  const usersCollection = db.collection("user");

  const user = {
    _id: userId,
    email,
    emailVerified: false,
    name: `Test User ${suffix}`,
    image: null,
    createdAt: now,
    updatedAt: now,
  };

  const insertResult = await usersCollection.insertOne(user);

  // Verify the insert was successful
  if (!insertResult.acknowledged) {
    throw new Error(`Failed to insert user: ${email}`);
  }

  // Verify we can query it back immediately
  const queriedUser = await usersCollection.findOne({ _id: userId });
  if (!queriedUser) {
    // Silently fail without leaking database implementation details
    throw new Error(`Failed to create user in database`);
  }

  track?.add("user", userId);

  return {
    id: userId.toHexString(),
    email,
    emailVerified: false,
    name: `Test User ${suffix}`,
    image: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Seed a user with a specific name prefix (for limit/search tests).
 */
export async function seedNamedUser(name: string, email: string, track?: CleanupTracker) {
  const userId = new Types.ObjectId();
  const now = new Date();
  if (mongoose.connection.readyState !== 1) throw new Error("MongoDB connection not ready");
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection has no active database");
  await db.collection("user").insertOne({
    _id: userId, email, emailVerified: false, name, image: null, createdAt: now, updatedAt: now,
  });
  track?.add("user", userId);
  return { id: userId.toHexString(), email, name };
}

// Shared test helpers for TRPC router tests.
export function uid() {
  return uniqueId();
}

export async function makeAnonCaller() {
  const { appRouter } = await import("@/server/trpc/router");
  return appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] });
}

export async function makeAuthCaller(
  userId: string,
  opts: {
    email?: string;
    tier?: string;
    isAdmin?: boolean;
    emailVerified?: boolean;
    collabCookbookIds?: string[];
    sharedOwnerIds?: string[];
  } = {},
) {
  const { appRouter } = await import("@/server/trpc/router");
  return appRouter.createCaller({
    session: { id: "s1" } as never,
    user: {
      id: userId,
      email: opts.email ?? "test@test.com",
      emailVerified: opts.emailVerified ?? true,
      tier: opts.tier,
      isAdmin: opts.isAdmin ?? false,
    } as never,
    getCollabCookbookIds: () => Promise.resolve(opts.collabCookbookIds ?? []),
    sharedOwnerIds: opts.sharedOwnerIds ?? [],
  });
}

export async function makeTieredCaller(tier: UserTier, isAdmin = false) {
  return makeAuthCaller(new Types.ObjectId().toHexString(), { tier, isAdmin });
}

/** Sets a user's tier directly in the BetterAuth user collection (bypasses billing). */
export async function setUserTier(userId: string, tier: string) {
  const { getBetterAuthCollection } = await import("@/db");
  await getBetterAuthCollection("user").updateOne(
    { _id: new Types.ObjectId(userId) },
    { $set: { tier } },
  );
}

/** Seeds a grant and returns a recipient caller whose sharedOwnerIds reflects it live. */
export async function callerFor(recipientId: string, opts: { tier?: string } = {}) {
  const sharedOwnerIds = await resolveSharedOwnerIds(recipientId);
  return makeAuthCaller(recipientId, { tier: opts.tier ?? "home-cook", sharedOwnerIds });
}


/**
 * Resolves the current `sharedOwnerIds` a recipient would see, via the same
 * `sharingEligibleOwnerStages()` pipeline `ctx.sharedOwnerIds` uses (context.ts).
 * Re-runs the real eligibility computation rather than assuming grants are always
 * eligible, so tests exercise the same tier/admin gating production requests do.
 */
export async function resolveSharedOwnerIds(recipientId: string): Promise<string[]> {
  const { sharingEligibleOwnerStages } = await import("../_helpers");
  const { LibraryShare } = await import("@/db/models");
  const rows = await LibraryShare.aggregate<{ ownerId: Types.ObjectId }>([
    { $match: { recipientId: new Types.ObjectId(recipientId) } },
    ...sharingEligibleOwnerStages(),
    { $project: { ownerId: 1 } },
  ]);
  return rows.map((r) => r.ownerId.toString());
}

/** Seeds an owner + recipient pair with an active `LibraryShare` grant between them. */
export async function seedLibraryShareGrant(opts: { ownerTier?: string } = {}, track?: CleanupTracker) {
  const { LibraryShare } = await import("@/db/models");
  const owner = await seedUserWithBetterAuth(track);
  await setUserTier(owner.id, opts.ownerTier ?? "executive-chef");
  const recipient = await seedUserWithBetterAuth(track);
  const grant = await LibraryShare.create({ ownerId: owner.id, recipientId: recipient.id, addedBy: owner.id });
  track?.add(LibraryShare, grant._id);
  return { owner, recipient, grant };
}

/**
 * Seeds a grant plus a single private recipe owned by the grantor — the setup
 * shared across most of the sharing-read-path test suites. `recipeFields`
 * overrides/extends the default private recipe.
 */
export async function seedGrantWithPrivateRecipe(recipeFields: Record<string, unknown> = {}, track?: CleanupTracker) {
  const { owner, recipient, grant } = await seedLibraryShareGrant({}, track);
  const fields = { name: uniqueName("Secret Soup"), isPublic: false, ...recipeFields };
  const recipe = track ? await track.createRecipe(owner.id, fields) : await makeRecipe(owner.id, fields);
  return { owner, recipient, grant, recipe };
}

/** Seeds a grant plus a single private cookbook owned by the grantor. */
export async function seedGrantWithPrivateCookbook(cookbookFields: Record<string, unknown> = {}, track?: CleanupTracker) {
  const { owner, recipient, grant } = await seedLibraryShareGrant({}, track);
  const fields = { name: uniqueName("Secret Book"), isPublic: false, ...cookbookFields };
  const cookbook = track ? await track.createCookbook(owner.id, fields) : await makeCookbook(owner.id, fields);
  return { owner, recipient, grant, cookbook };
}

/**
 * Seeds a grant, a private recipe owned by the grantor, and the recipient's own
 * cookbook already containing that recipe as a cross-owner entry.
 */
export async function seedGrantWithCookbookEntry(recipeFields: Record<string, unknown> = {}, track?: CleanupTracker) {
  const { owner, recipient, grant, recipe: sharedRecipe } = await seedGrantWithPrivateRecipe(recipeFields, track);
  const fields = { isPublic: false, recipes: [{ recipeId: sharedRecipe.id, orderIndex: 0 }] };
  const ownCookbook = track ? await track.createCookbook(recipient.id, fields) : await makeCookbook(recipient.id, fields);
  return { owner, recipient, grant, sharedRecipe, ownCookbook };
}

export async function withSeededUser<TReturn>(
  fn: (
    user: {
      id: string;
      email: string;
      emailVerified: boolean;
      name: string;
      image: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    caller: Awaited<ReturnType<typeof makeAuthCaller>>,
  ) => Promise<TReturn>,
  track?: CleanupTracker,
): Promise<TReturn> {
  const user = await seedUserWithBetterAuth(track);
  const caller = await makeAuthCaller(user.id, { email: user.email });
  return fn(user, caller);
}
