import { test, expect } from '@bgotink/playwright-coverage'
import type { Page } from '@playwright/test'

// The worker only registers in production builds. CI runs the Nitro production
// server; locally run `npm run build`, start `node .output/server/index.mjs`
// and set SW_E2E=1.
test.skip(
  !process.env.CI && !process.env.SW_E2E,
  'Service worker E2E needs the production server (CI or SW_E2E=1)',
)

test.use({ serviceWorkers: 'allow' })

async function activateWorker(page: Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // Ensure the page is controlled (clients.claim) before going offline.
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true)
}

test.describe('service worker', () => {
  test('T21: registers and shows the offline page when navigation fails', async ({ page, context }) => {
    await activateWorker(page)
    await context.setOffline(true)
    await page.goto('/recipes').catch(() => {})
    await expect(page.getByRole('heading', { name: "You're offline" })).toBeVisible()
    await expect(page.getByText('My CookBooks', { exact: true })).toBeVisible()
  })

  test('T22: Try Again recovers once back online', async ({ page, context }) => {
    await activateWorker(page)
    await context.setOffline(true)
    await page.goto('/').catch(() => {})
    await expect(page.getByRole('button', { name: 'Try Again' })).toBeVisible()
    await context.setOffline(false)
    await page.getByRole('button', { name: 'Try Again' }).click()
    await expect(page.getByRole('heading', { name: "You're offline" })).toBeHidden()
    await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
  })

  test('T23: Cache Storage holds only the offline shell', async ({ page }) => {
    await activateWorker(page)
    await page.goto('/recipes')
    await page.goto('/')
    const snapshot = await page.evaluate(async () => {
      const keys = await caches.keys()
      const entries: string[] = []
      for (const key of keys) {
        const cache = await caches.open(key)
        for (const r of await cache.keys()) entries.push(new URL(r.url).pathname)
      }
      return { keys, entries: entries.sort() }
    })
    expect(snapshot.keys).toEqual(['cookbook-shell-v1'])
    for (const path of snapshot.entries) {
      expect(['/offline.html', '/logo192.png']).toContain(path)
    }
    expect(snapshot.entries).toContain('/offline.html')
  })

  test('T24: non-GET and API requests are not answered by the worker', async ({ page, context }) => {
    await activateWorker(page)
    await context.setOffline(true)
    const outcome = await page.evaluate(async () => {
      const post = await fetch('/api/auth/sign-out', { method: 'POST' }).then(
        (r) => r.text(),
        () => 'network-error',
      )
      const get = await fetch('/api/auth/get-session').then(
        (r) => r.text(),
        () => 'network-error',
      )
      return { post, get }
    })
    expect(outcome.post).toBe('network-error')
    expect(outcome.get).toBe('network-error')
  })
})
