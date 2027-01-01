import { test, expect } from "@bgotink/playwright-coverage"
import { PWA_PATHS, cspAllowsSelf } from "@/lib/pwa-headers"

const NO_REDIRECT = { maxRedirects: 0 } as const
const revalidates = (cc: string) =>
  /no-cache/.test(cc) || (/max-age=0/.test(cc) && /must-revalidate/.test(cc))

test.describe("PWA asset delivery headers", () => {
  test("/sw.js revalidates on every navigation (T3)", async ({ request }) => {
    const res = await request.get("/sw.js", NO_REDIRECT)
    expect(res.status()).toBe(200)
    expect(res.headers()["content-type"]).toMatch(/^text\/javascript/)
    expect(revalidates(res.headers()["cache-control"] ?? "")).toBe(true)
  })

  test("/manifest.webmanifest has content type and short cache (T4)", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest", NO_REDIRECT)
    expect(res.status()).toBe(200)
    expect(res.headers()["content-type"]).toMatch(/^application\/manifest\+json/)
    expect(res.headers()["cache-control"]).toContain("max-age=86400")
  })

  test("/offline.html revalidates (T5)", async ({ request }) => {
    const res = await request.get("/offline.html", NO_REDIRECT)
    expect(res.status()).toBe(200)
    expect(res.headers()["content-type"]).toMatch(/^text\/html/)
    expect(revalidates(res.headers()["cache-control"] ?? "")).toBe(true)
  })

  test("manifest icons use a modest, non-immutable cache (T6)", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json()
    const icons: { src: string }[] = manifest.icons ?? []
    expect(icons.length).toBeGreaterThan(0)
    for (const icon of icons) {
      const res = await request.get(new URL(icon.src, "http://x/manifest.webmanifest").pathname, NO_REDIRECT)
      expect(res.status(), icon.src).toBe(200)
      expect(res.headers()["content-type"], icon.src).toMatch(/^image\//)
      const cc = res.headers()["cache-control"] ?? ""
      const maxAge = Number(/max-age=(\d+)/.exec(cc)?.[1])
      expect(maxAge, icon.src).toBeLessThanOrEqual(86400)
      expect(cc, icon.src).not.toContain("immutable")
    }
  })

  test("/sw.js has a validator and supports conditional requests (T7)", async ({ request }) => {
    const first = await request.get("/sw.js", NO_REDIRECT)
    const etag = first.headers()["etag"]
    const lastModified = first.headers()["last-modified"]
    expect(etag || lastModified).toBeTruthy()
    if (etag) {
      const second = await request.get("/sw.js", {
        ...NO_REDIRECT,
        headers: { "if-none-match": etag },
      })
      expect(second.status()).toBe(304)
    } else {
      const second = await request.get("/sw.js", {
        ...NO_REDIRECT,
        headers: { "if-modified-since": lastModified },
      })
      expect(second.status()).toBe(304)
    }
  })

  for (const path of PWA_PATHS) {
    test(`${path} is public: no redirect, no cookies (T8)`, async ({ request }) => {
      const res = await request.get(path, NO_REDIRECT)
      expect(res.status()).toBe(200)
      expect(res.headers()["location"]).toBeUndefined()
      expect(res.headers()["set-cookie"]).toBeUndefined()
    })
  }

  test("manifest icons are public: no redirect, no cookies (T8)", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json()
    expect(manifest.icons.length).toBeGreaterThan(0)
    for (const icon of manifest.icons as { src: string }[]) {
      const path = new URL(icon.src, "http://x/manifest.webmanifest").pathname
      const res = await request.get(path, NO_REDIRECT)
      expect(res.status(), path).toBe(200)
      expect(res.headers()["location"], path).toBeUndefined()
      expect(res.headers()["set-cookie"], path).toBeUndefined()
    }
  })

  // Static files are served before the request middleware, so this holds whether or not
  // APP_PRIMARY_URL is set. With it set to another host (see PR notes) `/` is redirected
  // while `/sw.js` still returns 200; the middleware's own behavior is covered by
  // src/__tests__/domain-redirect.test.ts.
  test("/sw.js is reachable on a non-primary host (T9)", async ({ request }) => {
    const res = await request.get("/sw.js", {
      ...NO_REDIRECT,
      headers: { host: "cookbook-tanstack.fly.dev" },
    })
    expect(res.status()).toBe(200)
    expect(res.headers()["location"]).toBeUndefined()
  })

  test("manifest scope and start_url are relative (T10)", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json()
    for (const key of ["start_url", "scope"] as const) {
      expect(manifest[key], `${key} must be present`).toEqual(expect.any(String))
      expect(manifest[key], key).toMatch(/^\/(?!\/)/)
    }
  })

  test("CSP, if present, permits worker and manifest (T11)", async ({ request }) => {
    const res = await request.get("/")
    const csp = res.headers()["content-security-policy"]
    if (!csp) {
      expect(csp).toBeUndefined()
      return
    }
    for (const name of ["worker-src", "manifest-src"] as const) {
      expect(cspAllowsSelf(csp, name), name).toBe(true)
    }
  })

  test("robots.txt and ads.txt are unaffected (T12)", async ({ request }) => {
    for (const path of ["/robots.txt", "/ads.txt"]) {
      const res = await request.get(path, NO_REDIRECT)
      expect(res.status(), path).toBe(200)
      expect(res.headers()["content-type"], path).toMatch(/^text\/plain/)
    }
  })
})
