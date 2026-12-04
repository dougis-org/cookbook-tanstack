// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest"
import mongoose from "mongoose"
import { withCleanDb } from "@/test-helpers/with-clean-db"
import { uniqueName } from "@/test-helpers/unique"

afterEach(() => vi.unstubAllEnvs())

describe("withCleanDb in shared mode", () => {
  it("does not wipe anything and returns fn's result", async () => {
    vi.stubEnv("TEST_SHARED_DB", "1")
    const col = mongoose.connection.collection("with_clean_db_shared_probe")
    const marker = uniqueName("marker")
    await col.insertOne({ marker })
    try {
      const result = await withCleanDb(async () => 42)
      expect(result).toBe(42)
      expect(await col.countDocuments({ marker })).toBe(1)
    } finally {
      await col.deleteMany({ marker })
    }
  })
})
