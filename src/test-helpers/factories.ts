/**
 * Small entity factories for database tests. Each call creates a document with
 * unique identifiers and returns it. Prefer the cleanup tracker's `track.createX`
 * wrappers (cleanup.ts), which also register the document for scoped deletion.
 */
import mongoose, { Types } from "mongoose"
import { Recipe, Cookbook, Source, Classification } from "@/db/models"
import { uniqueEmail, uniqueName, uniqueSlug } from "./unique"

export interface TestUser {
  id: string
  email: string
  name: string
  tier?: string
}

/** Insert a user into the BetterAuth "user" collection (what seedUserWithBetterAuth does). */
export async function makeUser(overrides: { email?: string; name?: string; tier?: string } = {}): Promise<TestUser> {
  const db = mongoose.connection.db
  if (!db) throw new Error("MongoDB connection not ready")
  const _id = new Types.ObjectId()
  const now = new Date()
  const email = overrides.email ?? uniqueEmail()
  const name = overrides.name ?? uniqueName("Test User")
  await db.collection("user").insertOne({
    _id, email, name, emailVerified: false, image: null, createdAt: now, updatedAt: now,
    ...(overrides.tier ? { tier: overrides.tier } : {}),
  })
  return { id: _id.toHexString(), email, name, tier: overrides.tier }
}

/** Create a recipe owned by `userId`. Public by default; extra fields override. */
export async function makeRecipe(userId: string, fields: Record<string, unknown> = {}) {
  return new Recipe({ name: uniqueName("Recipe"), userId, isPublic: true, ...fields }).save()
}

/** Create a cookbook owned by `userId`. Public by default; extra fields override. */
export async function makeCookbook(userId: string, fields: Record<string, unknown> = {}) {
  return new Cookbook({ name: uniqueName("Cookbook"), userId, isPublic: true, recipes: [], ...fields }).save()
}

/** Create a source with a unique slug. */
export async function makeSource(fields: Record<string, unknown> = {}) {
  return new Source({ name: uniqueName("Source"), slug: uniqueSlug("source"), ...fields }).save()
}

/** Create a classification with a unique slug. */
export async function makeClassification(fields: Record<string, unknown> = {}) {
  return new Classification({ name: uniqueName("Classification"), slug: uniqueSlug("class"), ...fields }).save()
}
