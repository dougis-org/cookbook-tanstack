// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { TRPCError } from '@trpc/server'
import { Types } from 'mongoose'
import { Recipe } from '@/db/models'
import { createCleanupTracker } from '@/test-helpers/cleanup'
import { RECIPE_EXPORT_VERSION } from '@/lib/export'
import type { UserTier } from '@/types/user'
import { makeAuthCaller } from './test-helpers'

vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: vi.fn() } } }))
vi.mock('@/lib/recipe-url-import', () => ({
  fetchAndNormalizeRecipe: vi.fn(),
  validateImportUrl: vi.fn(),
}))
vi.mock('@/lib/ai-extractor', () => ({
  createAnthropicExtractor: vi.fn(() => ({ extract: vi.fn() })),
}))

const { fetchAndNormalizeRecipe } = await import('@/lib/recipe-url-import')
const mockFetchAndNormalize = vi.mocked(fetchAndNormalizeRecipe)

const EXEC_TIER = 'executive-chef'
const NON_IMPORT_TIER = 'home-cook'

const PARSED_RECIPE = {
  name: 'Pasta Carbonara',
  ingredients: 'eggs, bacon',
  instructions: 'Mix and cook',
  isPublic: true,
  mealIds: [],
  courseIds: [],
  preparationIds: [],
  _version: RECIPE_EXPORT_VERSION,
}

const track = createCleanupTracker()
const ownerIds: string[] = []

async function seedUser() {
  const user = await track.createUser()
  ownerIds.push(user.id)
  return user
}

async function makeTieredCaller(tier: UserTier) {
  const user = await seedUser()
  return makeAuthCaller(user.id, { tier })
}

describe('recipes.importFromUrl', () => {
  afterEach(async () => {
    // importFromUrl creates recipes owned by the test users; delete only those.
    await Recipe.collection.deleteMany({ userId: { $in: ownerIds.splice(0).map((id) => new Types.ObjectId(id)) } })
    await track.cleanup()
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    mockFetchAndNormalize.mockResolvedValue(PARSED_RECIPE)
    const { urlImportRateLimiter } = await import('@/lib/rate-limiter')
    urlImportRateLimiter.reset()
  })

  it('throws PAYMENT_REQUIRED when user tier cannot import', async () => {
    const caller = await makeTieredCaller(NON_IMPORT_TIER)
    await expect(
      caller.recipes.importFromUrl({ url: 'https://example.com/recipe' })
    ).rejects.toMatchObject({ code: 'PAYMENT_REQUIRED' })
  })

  it('throws UNAUTHORIZED when user is not authenticated', async () => {
    const { appRouter } = await import('@/server/trpc/router')
    const caller = appRouter.createCaller({ session: null, user: null, getCollabCookbookIds: () => Promise.resolve([]), sharedOwnerIds: [] })
    await expect(
      caller.recipes.importFromUrl({ url: 'https://example.com/recipe' })
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
  })

  it('throws TOO_MANY_REQUESTS when rate limit exceeded', async () => {
    const user = await seedUser()
    const caller = await makeAuthCaller(user.id, { tier: EXEC_TIER })

    const { urlImportRateLimiter } = await import('@/lib/rate-limiter')
    for (let i = 0; i < 10; i++) {
      urlImportRateLimiter.record(user.id)
    }

    await expect(
      caller.recipes.importFromUrl({ url: 'https://example.com/recipe' })
    ).rejects.toMatchObject({ code: 'TOO_MANY_REQUESTS' })
  })

  it('creates a recipe and returns its id on success', async () => {
    const user = await seedUser()
    const caller = await makeAuthCaller(user.id, { tier: EXEC_TIER })

    const result = await caller.recipes.importFromUrl({
      url: 'https://example.com/recipe',
    })

    expect(result).toHaveProperty('id')
    expect(typeof result.id).toBe('string')
  })

  it('propagates TRPCError from fetchAndNormalizeRecipe', async () => {
    mockFetchAndNormalize.mockRejectedValue(
      new TRPCError({ code: 'BAD_REQUEST', message: 'URL not allowed' })
    )

    const user = await seedUser()
    const caller = await makeAuthCaller(user.id, { tier: EXEC_TIER })

    await expect(
      caller.recipes.importFromUrl({ url: 'https://example.com/recipe' })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST', message: 'URL not allowed' })
  })

  it('admin bypasses tier check', async () => {
    const user = await seedUser()
    const caller = await makeAuthCaller(user.id, { isAdmin: true })

    const result = await caller.recipes.importFromUrl({
      url: 'https://example.com/recipe',
    })

    expect(result).toHaveProperty('id')
  })
})
