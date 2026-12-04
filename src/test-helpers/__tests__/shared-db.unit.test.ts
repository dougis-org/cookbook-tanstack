// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest"
import mongoose from "mongoose"
import { isSharedDb, sharedDbName, testDbName } from "@/test-helpers/shared-db"

afterEach(() => vi.unstubAllEnvs())

describe("shared-db config", () => {
  it("defaults to per-worker database names", () => {
    vi.stubEnv("TEST_SHARED_DB", "")
    expect(isSharedDb()).toBe(false)
    expect(testDbName("7")).toBe("test_worker_7")
  })

  it("uses one database name for every worker when TEST_SHARED_DB=1", () => {
    vi.stubEnv("TEST_SHARED_DB", "1")
    vi.stubEnv("TEST_SHARED_DB_NAME", "")
    expect(isSharedDb()).toBe(true)
    expect(sharedDbName()).toBe("test_shared")
    expect(testDbName("1")).toBe("test_shared")
    expect(testDbName("9")).toBe("test_shared")
  })

  it("honours TEST_SHARED_DB_NAME", () => {
    vi.stubEnv("TEST_SHARED_DB", "1")
    vi.stubEnv("TEST_SHARED_DB_NAME", "my_run")
    expect(testDbName("3")).toBe("my_run")
  })

  it("db-connect connected this worker to the expected database", () => {
    // Env at process start decides the mode; the connection must match testDbName().
    expect(mongoose.connection.name).toBe(testDbName())
  })
})
