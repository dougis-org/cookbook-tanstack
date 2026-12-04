// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest"
import mongoose from "mongoose"
import { sharedDbName } from "@/test-helpers/shared-db"

afterEach(() => vi.unstubAllEnvs())

describe("shared-db config", () => {
  it("defaults to test_shared", () => {
    vi.stubEnv("TEST_SHARED_DB_NAME", "")
    expect(sharedDbName()).toBe("test_shared")
  })

  it("honours TEST_SHARED_DB_NAME", () => {
    vi.stubEnv("TEST_SHARED_DB_NAME", "my_run")
    expect(sharedDbName()).toBe("my_run")
  })

  it("db-connect connected this worker to the shared database", () => {
    // Env at process start decides the name; the connection must match it.
    expect(mongoose.connection.name).toBe(sharedDbName())
  })
})
