import { test, expect } from '@bgotink/playwright-coverage'

async function expectHead(page: import('@playwright/test').Page) {
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1)
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1)
  await expect(page.locator('link[rel="icon"][href="/favicon.svg"]')).toHaveCount(1)
  await expect(page.locator('link[rel="icon"][href="/favicon-32.png"]')).toHaveCount(1)
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1)
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveCount(1)
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveCount(1)
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'default')
  await expect(page.locator('meta[name="viewport"]')).toHaveCount(1)
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/)
}

test.describe('PWA head', () => {
  test('head tags appear exactly once on load and after client navigation', async ({ page }) => {
    await page.goto('/')
    await expectHead(page)
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.locator('aside a[href="/recipes"]').first().click()
    await page.waitForURL(/\/recipes/)
    await expectHead(page)
  })

  test('standalone chrome offers a way home and a menu on a deep page', async ({ page }) => {
    await page.goto('/recipes')
    await expect(page.locator('header.site-header a[href="/"]').first()).toBeVisible()
    await page.getByRole('button', { name: 'Open menu' }).click()
    await expect(page.locator('aside')).toBeVisible()
  })
})
