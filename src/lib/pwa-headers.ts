/**
 * Single source of truth for PWA asset delivery headers. Consumed by
 * `nitro({ routeRules })` in vite.config.ts and asserted by unit and E2E tests.
 */
export const PWA_PATHS = [
  "/sw.js",
  "/manifest.webmanifest",
  "/offline.html",
] as const

/** Icon filenames are not content-hashed, so keep the cache modest (<= 1 day). */
export const pwaRouteRules: Record<string, { headers: Record<string, string> }> = {
  "/sw.js": {
    headers: {
      "content-type": "text/javascript; charset=utf-8",
      "cache-control": "no-cache",
    },
  },
  "/manifest.webmanifest": {
    headers: {
      "content-type": "application/manifest+json",
      "cache-control": "public, max-age=86400",
    },
  },
  "/offline.html": {
    headers: { "cache-control": "no-cache" },
  },
  "/icons/**": {
    headers: { "cache-control": "public, max-age=86400" },
  },
}

const CSP_FALLBACKS = {
  "worker-src": ["worker-src", "child-src", "script-src", "default-src"],
  "manifest-src": ["manifest-src", "default-src"],
} as const

/** True when the effective CSP source list for `directive` (after fallback) includes 'self'. */
export function cspAllowsSelf(
  csp: string,
  directive: keyof typeof CSP_FALLBACKS,
): boolean {
  const directives = new Map(
    csp
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...sources] = d.split(/\s+/)
        return [name.toLowerCase(), sources] as const
      }),
  )
  for (const name of CSP_FALLBACKS[directive]) {
    const sources = directives.get(name)
    if (sources) return sources.includes("'self'")
  }
  return true // no applicable directive: the policy does not restrict it
}
