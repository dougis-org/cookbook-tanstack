// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest'
import { Types } from 'mongoose'
import { createCleanupTracker } from '@/test-helpers/cleanup'
import { RecipeNote, AdminAuditLog } from '@/db/models'
import { getMongoClient } from '@/db'
import { makeAuthCaller } from './test-helpers'
import type { UserTier } from '@/types/user'

const track = createCleanupTracker()
const seededUserIds: string[] = []
afterEach(async () => {
  // setTier writes audit-log rows and the tests upsert notes; remove only ours.
  await AdminAuditLog.deleteMany({ targetUserId: { $in: seededUserIds } })
  await RecipeNote.deleteMany({ userId: { $in: seededUserIds.map((id) => new Types.ObjectId(id)) } })
  seededUserIds.length = 0
  await track.cleanup()
})

const seedUserWithTier = async (tier: UserTier) => {
  const user = await track.createUser({ tier })
  seededUserIds.push(user.id)
  return user
}

const makeAdminCaller = () => {
  const adminId = new Types.ObjectId().toHexString()
  return makeAuthCaller(adminId, { email: 'admin@test.com', isAdmin: true })
}

const readDbTier = async (userId: string): Promise<UserTier> => {
  const [dbUser] = await getMongoClient().db().collection('user').find({ _id: new Types.ObjectId(userId) }).limit(1).toArray()
  return dbUser?.tier as UserTier
}

describe('admin.users.setTier — notes tier visibility', () => {
  it('downgrade: note content withheld immediately on next request', async () => {
    const user = await seedUserWithTier('sous-chef')
    const recipe = await track.createRecipe(user.id, { name: 'R' })
    const recipeId = recipe._id.toHexString()

    const sousChefCaller = await makeAuthCaller(user.id, { tier: 'sous-chef' })
    await sousChefCaller.privateRecipeNotes.upsert({ recipeId, body: 'Secret note' })

    const adminCaller = await makeAdminCaller()
    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })
    const tier1 = await readDbTier(user.id)
    expect(tier1).toBe('home-cook')

    const homeCookCaller = await makeAuthCaller(user.id, { tier: tier1 })
    const result = await homeCookCaller.privateRecipeNotes.get({ recipeId })
    expect(result).toEqual({ hasNote: true, note: null })
  })

  it('re-upgrade: original note body restored intact', async () => {
    const user = await seedUserWithTier('sous-chef')
    const recipe = await track.createRecipe(user.id, { name: 'R' })
    const recipeId = recipe._id.toHexString()

    const sousChefCaller = await makeAuthCaller(user.id, { tier: 'sous-chef' })
    await sousChefCaller.privateRecipeNotes.upsert({ recipeId, body: 'Original body' })

    const adminCaller = await makeAdminCaller()
    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })
    expect(await readDbTier(user.id)).toBe('home-cook')
    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'sous-chef' })
    const restoredTier = await readDbTier(user.id)
    expect(restoredTier).toBe('sous-chef')

    const restoredCaller = await makeAuthCaller(user.id, { tier: restoredTier })
    const result = await restoredCaller.privateRecipeNotes.get({ recipeId })
    expect(result.hasNote).toBe(true)
    expect(result.note).not.toBeNull()
    expect(result.note?.body).toBe('Original body')
    expect(result.note?.updatedAt).toBeInstanceOf(Date)
  })

  it('upgrade from zero: newly-entitled user with no notes gets { hasNote: false, note: null }', async () => {
    const user = await seedUserWithTier('prep-cook')
    const recipe = await track.createRecipe(user.id, { name: 'R' })
    const recipeId = recipe._id.toHexString()

    const adminCaller = await makeAdminCaller()
    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'executive-chef' })
    const upgradedTier = await readDbTier(user.id)
    expect(upgradedTier).toBe('executive-chef')

    const execChefCaller = await makeAuthCaller(user.id, { tier: upgradedTier })
    const result = await execChefCaller.privateRecipeNotes.get({ recipeId })
    expect(result).toEqual({ hasNote: false, note: null })
  })

  it('idempotent downgrade: RecipeNote document is unchanged after tier change', async () => {
    const user = await seedUserWithTier('sous-chef')
    const recipe = await track.createRecipe(user.id, { name: 'R' })
    const recipeId = recipe._id.toHexString()

    const sousChefCaller = await makeAuthCaller(user.id, { tier: 'sous-chef' })
    await sousChefCaller.privateRecipeNotes.upsert({ recipeId, body: 'Test body' })

    const userObjId = new Types.ObjectId(user.id)
    const noteBefore = (await RecipeNote.find({ userId: userObjId, recipeId: recipe._id }).limit(1).lean())[0] ?? null
    expect(noteBefore).not.toBeNull()

    const adminCaller = await makeAdminCaller()
    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })
    expect(await readDbTier(user.id)).toBe('home-cook')
    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })
    expect(await readDbTier(user.id)).toBe('home-cook')

    const noteAfter = (await RecipeNote.find({ userId: userObjId, recipeId: recipe._id }).limit(1).lean())[0] ?? null
    expect(noteAfter).toEqual(noteBefore)
  })
})
