// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest'
import { Types } from 'mongoose'
import { createCleanupTracker } from '@/test-helpers/cleanup'
import { Recipe, AdminAuditLog } from '@/db/models'
import { makeAuthCaller } from './test-helpers'

vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: vi.fn() } } }))

const track = createCleanupTracker()
const seededUserIds: string[] = []
afterEach(async () => {
  // setTier writes audit-log rows keyed by target user; remove only ours.
  await AdminAuditLog.deleteMany({ targetUserId: { $in: seededUserIds.splice(0) } })
  await track.cleanup()
})

async function makeAdminCaller(userId: string) {
  return makeAuthCaller(userId, { email: 'admin@test.com', isAdmin: true })
}

async function seedUserWithHigherTier(tier: 'sous-chef' | 'executive-chef') {
  const user = await track.createUser({ tier })
  seededUserIds.push(user.id)
  return user
}

describe('admin.users.setTier — full reconciliation integration', () => {
  it('downgrade to home-cook hides over-limit recipes from list', async () => {
    const user = await seedUserWithHigherTier('sous-chef')
    const adminCaller = await makeAdminCaller(new Types.ObjectId().toHexString())

    const base = new Date('2024-01-01T00:00:00Z')
    for (let i = 0; i < 15; i++) {
      const inserted = await Recipe.collection.insertOne({
        userId: new Types.ObjectId(user.id),
        name: `Recipe ${i}`,
        isPublic: true,
        hiddenByTier: false,
        mealIds: [],
        courseIds: [],
        preparationIds: [],
        createdAt: new Date(base.getTime() + i * 1000),
        updatedAt: new Date(base.getTime() + i * 1000),
      })
      track.add(Recipe, inserted.insertedId)
    }

    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })

    const caller = await makeAuthCaller(user.id)
    const result = await caller.recipes.list({ userId: user.id })
    expect(result.items).toHaveLength(10)
  })

  it('upgrade to executive-chef restores all hidden recipes in list', async () => {
    const user = await seedUserWithHigherTier('sous-chef')
    const adminCaller = await makeAdminCaller(new Types.ObjectId().toHexString())

    const base = new Date('2024-01-01T00:00:00Z')
    for (let i = 0; i < 15; i++) {
      const inserted = await Recipe.collection.insertOne({
        userId: new Types.ObjectId(user.id),
        name: `Recipe ${i}`,
        isPublic: true,
        hiddenByTier: false,
        mealIds: [],
        courseIds: [],
        preparationIds: [],
        createdAt: new Date(base.getTime() + i * 1000),
        updatedAt: new Date(base.getTime() + i * 1000),
      })
      track.add(Recipe, inserted.insertedId)
    }

    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })
    const caller = await makeAuthCaller(user.id)
    expect((await caller.recipes.list({ userId: user.id })).items).toHaveLength(10)

    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'executive-chef' })
    const result = await caller.recipes.list({ userId: user.id })
    expect(result.items).toHaveLength(15)
  })

  it('after downgrade, the 5 newest recipes have hiddenByTier: true in the DB', async () => {
    const user = await seedUserWithHigherTier('sous-chef')
    const adminCaller = await makeAdminCaller(new Types.ObjectId().toHexString())

    const base = new Date('2024-01-01T00:00:00Z')
    for (let i = 0; i < 15; i++) {
      const inserted = await Recipe.collection.insertOne({
        userId: new Types.ObjectId(user.id),
        name: `Recipe ${i}`,
        isPublic: true,
        hiddenByTier: false,
        mealIds: [],
        courseIds: [],
        preparationIds: [],
        createdAt: new Date(base.getTime() + i * 1000),
        updatedAt: new Date(base.getTime() + i * 1000),
      })
      track.add(Recipe, inserted.insertedId)
    }

    await adminCaller.admin.users.setTier({ userId: user.id, tier: 'home-cook' })

    const userObjId = new Types.ObjectId(user.id)
    const hiddenRecipes = await Recipe.find({
      userId: userObjId,
      hiddenByTier: true,
    }).lean()

    expect(hiddenRecipes).toHaveLength(5)
    const recipe9Timestamp = new Date(base.getTime() + 9 * 1000)
    for (const r of hiddenRecipes) {
      const createdAt = (r as { createdAt: Date }).createdAt
      expect(createdAt.getTime()).toBeGreaterThan(recipe9Timestamp.getTime())
    }
  })
})