import { describe, expect, it } from "vitest"
import { PWA_PATHS, pwaRouteRules, cspAllowsSelf } from "@/lib/pwa-headers"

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

describe("cspAllowsSelf", () => {
  it("falls back worker-src to script-src when child-src is absent", () => {
    const csp = "default-src *; script-src 'none'"
    expect(cspAllowsSelf(csp, "worker-src")).toBe(false)
  })

  it("falls back worker-src to child-src before script-src", () => {
    const csp = "default-src 'none'; script-src 'none'; child-src 'self'"
    expect(cspAllowsSelf(csp, "worker-src")).toBe(true)
  })

  it("falls back worker-src to default-src when nothing else is set", () => {
    expect(cspAllowsSelf("default-src 'self'", "worker-src")).toBe(true)
    expect(cspAllowsSelf("default-src https://cdn.example", "worker-src")).toBe(false)
  })

  it("falls back manifest-src to default-src only", () => {
    expect(cspAllowsSelf("default-src 'self'; script-src 'none'", "manifest-src")).toBe(true)
    expect(cspAllowsSelf("script-src 'self'; default-src 'none'", "manifest-src")).toBe(false)
  })

  it("prefers an explicit directive over fallbacks", () => {
    expect(cspAllowsSelf("worker-src 'none'; default-src 'self'", "worker-src")).toBe(false)
  })
})
