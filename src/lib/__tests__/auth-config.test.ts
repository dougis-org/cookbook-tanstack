import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mockBetterAuth = vi.fn((config) => ({
  __config: config,
  handler: vi.fn(),
  api: {
    getSession: vi.fn(),
    signUpEmail: vi.fn(),
  },
}))

const mockMongoDbAdapter = vi.fn(() => "mongodb-adapter")
const mockTanstackStartCookies = vi.fn(() => "tanstack-start-cookies-plugin")
const mockUsername = vi.fn(() => "username-plugin")
const mockJwt = vi.fn(() => "jwt-plugin")

vi.mock("better-auth", () => ({
  betterAuth: mockBetterAuth,
}))

vi.mock("better-auth/adapters/mongodb", () => ({
  mongodbAdapter: mockMongoDbAdapter,
}))

vi.mock("better-auth/tanstack-start", () => ({
  tanstackStartCookies: mockTanstackStartCookies,
}))

vi.mock("better-auth/plugins", () => ({
  username: mockUsername,
  jwt: mockJwt,
}))

vi.mock("@/db", () => ({
  getMongoClient: vi.fn(() => ({
    db: vi.fn(() => ({})),
  })),
}))

describe("auth configuration", () => {
  beforeEach(() => {
    vi.resetModules()
    mockBetterAuth.mockClear()
    mockMongoDbAdapter.mockClear()
    mockTanstackStartCookies.mockClear()
    mockUsername.mockClear()
  })

  it("pins the session and cookie cache timings used by the app", async () => {
    await import("@/lib/auth")

    expect(mockBetterAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        session: expect.objectContaining({
          expiresIn: 60 * 60 * 24 * 7,
          updateAge: 60 * 60 * 24,
          cookieCache: expect.objectContaining({
            enabled: true,
            maxAge: 5 * 60,
          }),
        }),
      }),
    )
  })

  it("keeps tanstackStartCookies as the final plugin", async () => {
    await import("@/lib/auth")

    const config = mockBetterAuth.mock.calls[0]?.[0]

    expect(config.plugins.at(-1)).toBe("tanstack-start-cookies-plugin")
    expect(config.plugins[0]).toBe("username-plugin")
  })

  it("includes user.additionalFields.tier with type string and default home-cook", async () => {
    await import("@/lib/auth")

    const config = mockBetterAuth.mock.calls[0]?.[0]

    expect(config.user?.additionalFields?.tier).toMatchObject({
      type: "string",
      defaultValue: "home-cook",
    })
  })

  it("includes user.additionalFields.isAdmin with type boolean and default false", async () => {
    await import("@/lib/auth")

    const config = mockBetterAuth.mock.calls[0]?.[0]

    expect(config.user?.additionalFields?.isAdmin).toMatchObject({
      type: "boolean",
      defaultValue: false,
    })
  })

  it("includes user.additionalFields.theme with type string, default dark, and required false", async () => {
    await import("@/lib/auth")

    const config = mockBetterAuth.mock.calls[0]?.[0]

    expect(config.user?.additionalFields?.theme).toMatchObject({
      type: "string",
      defaultValue: "dark",
      required: false,
    })
  })

  it("defines the five print placement fields as strings with defaults matching the resolver", async () => {
    await import("@/lib/auth")
    const { DEFAULT_PRINT_PLACEMENTS, PRINT_PLACEMENT_KEYS } = await import("@/lib/printPreferences")

    const config = mockBetterAuth.mock.calls[0]?.[0]
    const fields = config.user?.additionalFields

    for (const key of PRINT_PLACEMENT_KEYS) {
      expect(fields?.[key]).toMatchObject({
        type: "string",
        required: false,
        defaultValue: DEFAULT_PRINT_PLACEMENTS[key],
      })
      const schema = fields?.[key]?.validator?.input
      expect(schema.safeParse("header").success).toBe(true)
      expect(schema.safeParse("sideways").success).toBe(false)
    }
    expect(fields?.printCategory.defaultValue).toBe("footer")
  })

  it("defines printElementOrder as an optional string with no default and a permutation validator", async () => {
    await import("@/lib/auth")
    const { DEFAULT_PRINT_ORDER } = await import("@/lib/printPreferences")
    const field = mockBetterAuth.mock.calls[0]?.[0].user?.additionalFields?.printElementOrder
    expect(field).toMatchObject({ type: "string", required: false })
    expect(field.defaultValue).toBeUndefined()
    const schema = field.validator.input
    const keys = [...DEFAULT_PRINT_ORDER]
    expect(schema.safeParse(keys.join(",")).success).toBe(true)
    expect(schema.safeParse([...keys].reverse().join(",")).success).toBe(true)
    expect(schema.safeParse(keys.slice(1).join(",")).success).toBe(false)
    expect(schema.safeParse([...keys.slice(1), keys[1]].join(",")).success).toBe(false)
    expect(schema.safeParse([...keys.slice(1), "bogus"].join(",")).success).toBe(false)
    expect(schema.safeParse("").success).toBe(false)
    expect(schema.safeParse(5).success).toBe(false)
  })

  it("keeps printShowMeta as a legacy boolean input", async () => {
    await import("@/lib/auth")
    const config = mockBetterAuth.mock.calls[0]?.[0]
    expect(config.user?.additionalFields?.printShowMeta).toMatchObject({ type: "boolean" })
  })

  it("defines printShowImage as an optional boolean defaulting to false", async () => {
    await import("@/lib/auth")
    const config = mockBetterAuth.mock.calls[0]?.[0]
    expect(config.user?.additionalFields?.printShowImage).toMatchObject({
      type: "boolean",
      defaultValue: false,
      required: false,
    })
  })

  it("preserves existing config keys (emailAndPassword, session, plugins)", async () => {
    await import("@/lib/auth")

    const config = mockBetterAuth.mock.calls[0]?.[0]

    expect(config.emailAndPassword).toBeDefined()
    expect(config.session).toBeDefined()
    expect(config.plugins).toBeDefined()
  })

  describe("trustedOrigins", () => {
    afterEach(() => {
      delete process.env.BETTER_AUTH_TRUSTED_ORIGINS
    })

    it("populates trustedOrigins from BETTER_AUTH_TRUSTED_ORIGINS env var", async () => {
      process.env.BETTER_AUTH_TRUSTED_ORIGINS =
        "https://recipe.dougis.com,https://cookbook-tanstack.fly.dev"
      await import("@/lib/auth")
      const config = mockBetterAuth.mock.calls[0]?.[0]
      expect(config.trustedOrigins).toEqual([
        "https://recipe.dougis.com",
        "https://cookbook-tanstack.fly.dev",
      ])
    })

    it("defaults to empty array when BETTER_AUTH_TRUSTED_ORIGINS is not set", async () => {
      await import("@/lib/auth")
      const config = mockBetterAuth.mock.calls[0]?.[0]
      expect(config.trustedOrigins).toEqual([])
    })

    it("trims whitespace from each entry", async () => {
      process.env.BETTER_AUTH_TRUSTED_ORIGINS =
        "https://recipe.dougis.com , https://cookbook-tanstack.fly.dev"
      await import("@/lib/auth")
      const config = mockBetterAuth.mock.calls[0]?.[0]
      expect(config.trustedOrigins).toEqual([
        "https://recipe.dougis.com",
        "https://cookbook-tanstack.fly.dev",
      ])
    })

    it("handles single entry without splitting incorrectly", async () => {
      process.env.BETTER_AUTH_TRUSTED_ORIGINS = "https://recipe.dougis.com"
      await import("@/lib/auth")
      const config = mockBetterAuth.mock.calls[0]?.[0]
      expect(config.trustedOrigins).toEqual(["https://recipe.dougis.com"])
    })

    it("filters empty strings when env var is set to empty value", async () => {
      process.env.BETTER_AUTH_TRUSTED_ORIGINS = ""
      await import("@/lib/auth")
      const config = mockBetterAuth.mock.calls[0]?.[0]
      expect(config.trustedOrigins).toEqual([])
    })

    it("filters whitespace-only entries", async () => {
      process.env.BETTER_AUTH_TRUSTED_ORIGINS = "   "
      await import("@/lib/auth")
      const config = mockBetterAuth.mock.calls[0]?.[0]
      expect(config.trustedOrigins).toEqual([])
    })
  })

  describe("emailVerification — afterEmailVerification hook (T4.1)", () => {
    it("calls publishPendingRecipes with the verified user's id", async () => {
      const mockPublishPendingRecipes = vi.fn().mockResolvedValue(undefined)

      vi.doMock("@/server/recipes/pendingRecipes", () => ({
        publishPendingRecipes: mockPublishPendingRecipes,
      }))

      await import("@/lib/auth")

      const config = mockBetterAuth.mock.calls[0]?.[0]
      const hook = config?.emailVerification?.afterEmailVerification
      expect(typeof hook).toBe("function")

      await hook({ id: "user-123" })

      expect(mockPublishPendingRecipes).toHaveBeenCalledOnce()
      expect(mockPublishPendingRecipes).toHaveBeenCalledWith("user-123")
    })
  })
})
