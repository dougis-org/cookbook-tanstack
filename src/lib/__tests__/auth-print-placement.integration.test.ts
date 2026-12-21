// @vitest-environment node
/**
 * Integration test: the real Better-Auth updateUser path must reject invalid
 * print placement values (validator.input) and write nothing.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest"

vi.mock("better-auth/tanstack-start", () => ({
  tanstackStartCookies: () => ({ id: "tanstack-start-cookies-stub" }),
}))
vi.mock("@/lib/mail", () => ({ sendEmail: vi.fn().mockResolvedValue(undefined) }))

import { getBetterAuthCollection } from "@/db"
import { randomBytes } from "node:crypto"
import { ObjectId } from "mongodb"
import { uniqueEmail } from "@/test-helpers/unique"
import { PRINT_PLACEMENT_KEYS, PRINT_PLACEMENTS, DEFAULT_PRINT_ORDER } from "@/lib/printPreferences"

// auth captures the Mongo client at import time, so import it only after the
// shared setup file has connected the worker database.
let auth: (typeof import("@/lib/auth"))["auth"]
let headers: Headers
let email: string
const signedUpUserIds: string[] = []
// Throwaway credential generated per run (never a literal in source).
const testPassword = randomBytes(16).toString("hex")

async function storedUser() {
  return getBetterAuthCollection("user").findOne({ email })
}

beforeAll(async () => {
  auth = (await import("@/lib/auth")).auth
  email = uniqueEmail("placement")
  const res = await auth.api.signUpEmail({
    body: { email, password: testPassword, name: "Placement Tester" },
    returnHeaders: true,
  })
  signedUpUserIds.push(res.response.user.id)
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ")
  headers = new Headers({ cookie })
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

describe("print placement server-side validation", () => {
  it("stores new-account defaults", async () => {
    // Fresh account so the result does not depend on other tests having updated the shared one.
    const fresh = await auth.api.signUpEmail({
      body: { email: uniqueEmail("placement"), password: testPassword, name: "Placement Tester" },
    })
    signedUpUserIds.push(fresh.user.id)
    const user = await getBetterAuthCollection("user").findOne({ _id: new ObjectId(fresh.user.id) })
    expect(user?.printCategory).toBe("footer")
    expect(user?.printDifficulty).toBe("none")
  })

  it.each(PRINT_PLACEMENT_KEYS)("accepts every allowed value for %s", async (key) => {
    for (const value of PRINT_PLACEMENTS) {
      await auth.api.updateUser({ body: { [key]: value }, headers })
      expect((await storedUser())?.[key]).toBe(value)
    }
  })

  it.each(PRINT_PLACEMENT_KEYS)("rejects an out-of-range string for %s and writes nothing", async (key) => {
    await auth.api.updateUser({ body: { [key]: "footer" }, headers })
    await expect(auth.api.updateUser({ body: { [key]: "sideways" }, headers })).rejects.toThrow()
    expect((await storedUser())?.[key]).toBe("footer")
  })

  it.each([7, null, {}, true, ["header"]])("rejects non-string value %j and writes nothing", async (bad) => {
    await auth.api.updateUser({ body: { printCategory: "footer" }, headers })
    await expect(auth.api.updateUser({ body: { printCategory: bad as never }, headers })).rejects.toThrow()
    expect((await storedUser())?.printCategory).toBe("footer")
  })

  it("writes nothing from a mixed payload containing one invalid placement", async () => {
    await auth.api.updateUser({ body: { printCategory: "footer", theme: "dark" }, headers })
    await expect(
      auth.api.updateUser({ body: { theme: "light-warm", printCategory: "header", printServings: "bogus" }, headers }),
    ).rejects.toThrow()
    const user = await storedUser()
    expect(user?.theme).toBe("dark")
    expect(user?.printCategory).toBe("footer")
  })
})

describe("print image preference", () => {
  it("defaults to false for a new account and persists true without touching other print fields", async () => {
    const fresh = await auth.api.signUpEmail({
      body: { email: uniqueEmail("image"), password: testPassword, name: "Image Tester" },
      returnHeaders: true,
    })
    signedUpUserIds.push(fresh.response.user.id)
    const freshHeaders = new Headers({
      cookie: fresh.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    })
    const find = () => getBetterAuthCollection("user").findOne({ _id: new ObjectId(fresh.response.user.id) })
    expect((await find())?.printShowImage).toBe(false)
    const before = await find()
    await auth.api.updateUser({ body: { printShowImage: true }, headers: freshHeaders })
    const after = await find()
    expect(after?.printShowImage).toBe(true)
    expect(after?.printCategory).toBe(before?.printCategory)
    expect(after?.printShowIngredients).toBe(before?.printShowIngredients)
  })
})

describe("print element order server-side validation", () => {
  const reversed = [...DEFAULT_PRINT_ORDER].reverse().join(",")
  const original = DEFAULT_PRINT_ORDER.join(",")

  it("does not store a default order for a new account", async () => {
    const fresh = await auth.api.signUpEmail({
      body: { email: uniqueEmail("order"), password: testPassword, name: "Order Tester" },
    })
    signedUpUserIds.push(fresh.user.id)
    const user = await getBetterAuthCollection("user").findOne({ _id: new ObjectId(fresh.user.id) })
    expect(user?.printElementOrder ?? null).toBeNull()
  })

  it("accepts and stores a valid permutation", async () => {
    await auth.api.updateUser({ body: { printElementOrder: reversed }, headers })
    expect((await storedUser())?.printElementOrder).toBe(reversed)
  })

  it.each([
    ["unknown key", "printCategory,printDifficulty,printServings,printPrepTime,bogus"],
    ["duplicate", "printCategory,printCategory,printServings,printPrepTime,printCookTime"],
    ["missing key", "printCategory,printDifficulty,printServings,printPrepTime"],
    ["empty", ""],
    ["non-string", 7],
    ["array", ["printCategory"]],
  ])("rejects %s and leaves the stored order unchanged", async (_label, bad) => {
    await auth.api.updateUser({ body: { printElementOrder: original }, headers })
    await expect(auth.api.updateUser({ body: { printElementOrder: bad as never }, headers })).rejects.toThrow()
    expect((await storedUser())?.printElementOrder).toBe(original)
  })
})
