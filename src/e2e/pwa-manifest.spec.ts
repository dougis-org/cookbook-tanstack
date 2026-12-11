import { test, expect } from '@bgotink/playwright-coverage'

const MANIFEST = '/manifest.webmanifest'

test.describe('PWA manifest', () => {
  test('serves a parseable manifest with the brand name', async ({ request, page }) => {
    const res = await request.get(MANIFEST)
    expect(res.status()).toBe(200)
    const manifest = await res.json()
    await page.goto('/')
    const title = await page.title()
    expect(title.startsWith(manifest.name)).toBe(true)
  })

  test('every icon is served', async ({ request }) => {
    const manifest = await (await request.get(MANIFEST)).json()
    for (const icon of manifest.icons as { src: string }[]) {
      const res = await request.get(icon.src)
      expect(res.status(), icon.src).toBe(200)
    }
  })

  test('start_url renders like the home page', async ({ page }) => {
    await page.goto('/')
    const home = await page.locator('h1').first().innerText()
    const res = await page.goto('/?source=pwa')
    expect(res?.status()).toBe(200)
    expect(await page.locator('h1').first().innerText()).toBe(home)
  })

  // Enabled once #765 (serving headers) merges.
  test.fixme('content type is application/manifest+json (#765)', async ({ request }) => {
    const res = await request.get(MANIFEST)
    expect(res.headers()['content-type']).toContain('application/manifest+json')
  })
})
