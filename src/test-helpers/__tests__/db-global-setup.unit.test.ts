// @vitest-environment node
/**
 * Unit tests for db-global-setup.ts.
 *
 * Each test uses vi.resetModules() + vi.doMock() to get a fresh module
 * instance with a fresh (unset) `mongod` variable.
 */
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest"

beforeEach(() => {
  // Don't let a developer's exported TEST_MONGODB_URI change which path runs (order-independent under shuffle).
  vi.stubEnv("TEST_MONGODB_URI", "")
})

/** setup() always seeds reference data; stub the seeders so no real DB work happens. */
function mockSeeds() {
  return ["meals", "courses", "preparations", "classifications", "sources"].map((n) => {
    const fn = vi.fn().mockResolvedValue(undefined)
    const key = `seed${n[0].toUpperCase()}${n.slice(1)}`
    vi.doMock(`@/db/seeds/${n}`, () => ({ [key]: fn }))
    return fn
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  delete process.env.MONGODB_URI
  delete process.env.TEST_MONGODB_URI
})

describe("setup", () => {
  it("starts mongodb-memory-server, sets MONGODB_URI, and connects Mongoose", async () => {
    vi.resetModules()
    // Developers may export TEST_MONGODB_URI locally; this test covers the default path.
    vi.stubEnv("TEST_MONGODB_URI", "")

    const mockUri = "mongodb://127.0.0.1:27017/test"
    const mockGetUri = vi.fn().mockReturnValue(mockUri)
    const mockCreate = vi.fn().mockResolvedValue({ getUri: mockGetUri, stop: vi.fn() })
    const mockConnect = vi.fn().mockResolvedValue(undefined)

    mockSeeds()
    vi.doMock("mongodb-memory-server", () => ({
      MongoMemoryReplSet: { create: mockCreate },
    }))
    vi.doMock("mongoose", () => ({
      default: { connect: mockConnect, disconnect: vi.fn().mockResolvedValue(undefined) },
    }))

    const { setup } = await import("@/test-helpers/db-global-setup")
    await setup()

    expect(mockCreate).toHaveBeenCalledWith({ replSet: { count: 1 } })
    expect(process.env.MONGODB_URI).toBe(mockUri)
    expect(mockConnect).toHaveBeenCalledWith(mockUri)
  })
})

describe("setup with TEST_MONGODB_URI", () => {
  it("uses the external MongoDB and does not start mongodb-memory-server", async () => {
    vi.resetModules()
    const externalUri = "mongodb://127.0.0.1:27017/?directConnection=true"
    process.env.TEST_MONGODB_URI = externalUri

    const mockCreate = vi.fn()
    const mockConnect = vi.fn().mockResolvedValue(undefined)
    mockSeeds()
    vi.doMock("mongodb-memory-server", () => ({
      MongoMemoryReplSet: { create: mockCreate },
    }))
    vi.doMock("mongoose", () => ({
      default: { connect: mockConnect, disconnect: vi.fn().mockResolvedValue(undefined) },
    }))

    const { setup, teardown } = await import("@/test-helpers/db-global-setup")
    await setup()

    expect(mockCreate).not.toHaveBeenCalled()
    expect(process.env.MONGODB_URI).toBe(externalUri)
    expect(mockConnect).toHaveBeenCalledWith(externalUri)
    await expect(teardown()).resolves.toBeUndefined()
  })
})

describe("teardown", () => {
  it("is safe to call when setup() has never run (mongod is undefined)", async () => {
    vi.resetModules()

    const mockDisconnect = vi.fn().mockResolvedValue(undefined)

    mockSeeds()
    vi.doMock("mongodb-memory-server", () => ({
      MongoMemoryServer: { create: vi.fn() },
    }))
    vi.doMock("mongoose", () => ({
      default: { connect: vi.fn(), disconnect: mockDisconnect },
    }))

    const { teardown } = await import("@/test-helpers/db-global-setup")

    // mongod is still undefined — optional chaining makes stop a no-op
    await expect(teardown()).resolves.toBeUndefined()
    expect(mockDisconnect).toHaveBeenCalledOnce()
  })

  it("logs error but does not rethrow when stop() fails", async () => {
    vi.resetModules()

    const mockStop = vi.fn().mockRejectedValue(new Error("network timeout"))
    const mockCreate = vi.fn().mockResolvedValue({ getUri: vi.fn().mockReturnValue("mongodb://localhost/test"), stop: mockStop })
    const mockDisconnect = vi.fn().mockResolvedValue(undefined)

    mockSeeds()
    vi.doMock("mongodb-memory-server", () => ({
      MongoMemoryReplSet: { create: mockCreate },
    }))
    vi.doMock("mongoose", () => ({
      default: { connect: vi.fn().mockResolvedValue(undefined), disconnect: mockDisconnect },
    }))

    const { setup, teardown } = await import("@/test-helpers/db-global-setup")
    await setup()

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {})

    await expect(teardown()).resolves.toBeUndefined()
    expect(consoleSpy).toHaveBeenCalledWith(
      "Failed to stop mongodb-memory-server:",
      expect.any(Error),
    )
  })
})

describe("setup seeding", () => {
  it("connects to the shared database and seeds reference data once", async () => {
    vi.resetModules()
    vi.stubEnv("TEST_SHARED_DB_NAME", "shared_x")
    process.env.TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/?directConnection=true"

    const mockConnect = vi.fn().mockResolvedValue(undefined)
    const seeds = mockSeeds()
    vi.doMock("mongodb-memory-server", () => ({ MongoMemoryReplSet: { create: vi.fn() } }))
    vi.doMock("mongoose", () => ({
      default: { connect: mockConnect, disconnect: vi.fn().mockResolvedValue(undefined) },
    }))

    const { setup } = await import("@/test-helpers/db-global-setup")
    await setup()

    expect(mockConnect).toHaveBeenLastCalledWith(expect.stringContaining("/shared_x"))
    for (const fn of seeds) expect(fn).toHaveBeenCalledTimes(1)
  })
})
