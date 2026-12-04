/**
 * Vitest setupFiles entry — runs in every worker process before any tests.
 *
 * globalSetup only runs in the main process, so Mongoose is NOT connected in
 * workers. This file awaits mongoose.connect() in each worker using beforeAll,
 * ensuring the DB is ready before the first test executes.
 *
 * Every worker connects to the single shared database (TEST_SHARED_DB_NAME,
 * default test_shared); tests isolate themselves with unique data and scoped
 * cleanup (see shared-db.ts, cleanup.ts).
 *
 * Some test files import @/db which calls mongoose.connect(baseUri) at module
 * load time — before this beforeAll runs. We detect that case by checking
 * whether the active connection's database name matches the shared database,
 * and disconnect/reconnect if not.
 */
import { beforeAll } from "vitest"
import mongoose from "mongoose"
import { sharedDbName } from "./shared-db"

beforeAll(async () => {
  const baseUri = process.env.MONGODB_URI
  if (!baseUri) return

  const expectedDb = sharedDbName()
  const url = new URL(baseUri)
  url.pathname = `/${expectedDb}`
  const uri = url.toString()

  const state = mongoose.connection.readyState
  if (state === 0) {
    await mongoose.connect(uri)
  } else if (state === 2) {
    // Already connecting (likely from @/db module-load auto-connect to base URI).
    // Wait for it to complete, then check if it landed on the right database.
    await new Promise<void>((resolve, reject) => {
      mongoose.connection.once("connected", resolve)
      mongoose.connection.once("error", reject)
    })
    if (mongoose.connection.name !== expectedDb) {
      await mongoose.disconnect()
      await mongoose.connect(uri)
    }
  } else if (state === 1) {
    // Already connected — reconnect to the shared DB if on the wrong one.
    if (mongoose.connection.name !== expectedDb) {
      await mongoose.disconnect()
      await mongoose.connect(uri)
    }
  }
}, 30_000)
