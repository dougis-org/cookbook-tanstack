import { describe, expect, it } from "vitest"
import { PWA_PATHS, pwaRouteRules } from "@/lib/pwa-headers"

const cacheControl = (key: string) =>
  (pwaRouteRules[key] as { headers: Record<string, string> }).headers["cache-control"]

describe("pwaRouteRules", () => {
  it("defines rules for every PWA path", () => {
    expect(Object.keys(pwaRouteRules).sort()).toEqual(
      ["/icons/**", "/manifest.webmanifest", "/offline.html", "/sw.js"].sort(),
    )
  })

  it("exposes the PWA paths constant", () => {
    expect(PWA_PATHS).toEqual(
      expect.arrayContaining(["/sw.js", "/manifest.webmanifest", "/offline.html"]),
    )
  })

  it("serves the manifest with its content type and a one-day cache", () => {
    const rule = pwaRouteRules["/manifest.webmanifest"] as {
      headers: Record<string, string>
    }
    expect(rule.headers["content-type"]).toBe("application/manifest+json")
    expect(rule.headers["cache-control"]).toContain("max-age=86400")
  })

  it("revalidates the offline page", () => {
    expect(cacheControl("/offline.html")).toContain("no-cache")
  })

  it("never caches the service worker", () => {
    const value = cacheControl("/sw.js")
    expect(value).toContain("no-cache")
    expect(value).not.toMatch(/max-age=[1-9]/)
    expect(value).not.toContain("immutable")
  })

  it("uses a modest, non-immutable icon cache", () => {
    const value = cacheControl("/icons/**")
    const maxAge = Number(/max-age=(\d+)/.exec(value)?.[1])
    expect(maxAge).toBeGreaterThan(0)
    expect(maxAge).toBeLessThanOrEqual(86400)
    expect(value).not.toContain("immutable")
  })
})
