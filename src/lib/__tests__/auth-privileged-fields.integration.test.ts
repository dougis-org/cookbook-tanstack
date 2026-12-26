// @vitest-environment node
/**
 * Integration test: users must not be able to set their own tier or isAdmin
 * through the real Better-Auth sign-up and update-user endpoints.
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from "vitest"

vi.mock("better-auth/tanstack-start", () => ({
  tanstackStartCookies: () => ({ id: "tanstack-start-cookies-stub" }),
}))
vi.mock("@/lib/mail", () => ({ sendEmail: vi.fn().mockResolvedValue(undefined) }))

import { getBetterAuthCollection } from "@/db"
import { randomBytes } from "node:crypto"
import { ObjectId } from "mongodb"
import { uniqueEmail } from "@/test-helpers/unique"

// auth captures the Mongo client at import time, so import it only after the
// shared setup file has connected the worker database.
let auth: (typeof import("@/lib/auth"))["auth"]
const signedUpUserIds: string[] = []
// Throwaway credential generated per run (never a literal in source).
const testPassword = randomBytes(16).toString("hex")

const PRIVILEGED_FIELDS = [{ isAdmin: true }, { tier: "executive-chef" }]

async function post(path: string, body: Record<string, unknown>, cookie?: string) {
  const baseUrl = process.env.BETTER_AUTH_URL as string
  return auth.handler(
    new Request(`${baseUrl}/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: new URL(baseUrl).origin,
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    }),
  )
}

async function signUp(extra: Record<string, unknown> = {}) {
  const res = await post("/sign-up/email", {
    email: uniqueEmail("privileged"),
    password: testPassword,
    name: "Privileged Fields Tester",
    ...extra,
  })
  expect(res.status).toBe(200)
  const { user } = (await res.json()) as { user: { id: string } }
  signedUpUserIds.push(user.id)
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ")
  return { id: user.id, cookie }
}

function storedUser(id: string) {
  return getBetterAuthCollection("user").findOne({ _id: new ObjectId(id) })
}

beforeAll(async () => {
  auth = (await import("@/lib/auth")).auth
})

// Scoped cleanup: remove only the accounts this file signed up (user, session, account rows).
afterAll(async () => {
  for (const id of signedUpUserIds) {
    const _id = new ObjectId(id)
    for (const userId of [_id, id]) {
      await getBetterAuthCollection("session").deleteMany({ userId } as never)
      await getBetterAuthCollection("account").deleteMany({ userId } as never)
    }
    await getBetterAuthCollection("user").deleteOne({ _id })
  }
})

describe("privileged user fields", () => {
  it.each(PRIVILEGED_FIELDS)("sign-up ignores client-supplied %j", async (fields) => {
    const { id } = await signUp(fields)
    expect(await storedUser(id)).toMatchObject({ tier: "home-cook", isAdmin: false })
  })

  describe("update-user", () => {
    let user: Awaited<ReturnType<typeof signUp>>

    beforeEach(async () => {
      user = await signUp()
    })

    it.each(PRIVILEGED_FIELDS)("rejects %j and writes nothing", async (fields) => {
      const res = await post("/update-user", { ...fields, theme: "light-cool" }, user.cookie)
      expect(res.status).toBe(400)
      expect(await storedUser(user.id)).toMatchObject({ tier: "home-cook", isAdmin: false, theme: "dark" })
    })

    it.each([{ isAdmin: false }, { tier: "" }])("never writes the empty value %j", async (fields) => {
      const granted = { tier: "sous-chef", isAdmin: true }
      await getBetterAuthCollection("user").updateOne({ _id: new ObjectId(user.id) }, { $set: granted })
      await post("/update-user", { ...fields, theme: "light-cool" }, user.cookie)
      expect(await storedUser(user.id)).toMatchObject(granted)
    })

    it("still updates a user preference", async () => {
      const res = await post("/update-user", { theme: "light-cool" }, user.cookie)
      expect(res.status).toBe(200)
      expect(await storedUser(user.id)).toMatchObject({ theme: "light-cool" })
    })
  })
})
