import { test, expect } from '@bgotink/playwright-coverage'
import { gotoAndWaitForHydration, waitForHydration } from './helpers/app'

const COLORS = {
  dark: '#0f172a',
  'dark-greens': '#103c48',
  'light-cool': '#f1f5f9',
  'light-warm': '#fffbeb',
} as const

test.describe('PWA theme-color', () => {
  for (const [id, color] of Object.entries(COLORS)) {
    test(`stored ${id} sets the meta before hydration`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('cookbook-theme', t), id)
      const errors: string[] = []
      page.on('console', (m) => {
        if (/hydrat/i.test(m.text())) errors.push(m.text())
      })
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', color)
      await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1)
      await waitForHydration(page)
      expect(errors).toEqual([])
    })
  }

  test('switching theme in the drawer updates the meta', async ({ page }) => {
    await gotoAndWaitForHydration(page, '/')
    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByTestId('theme-dropdown-trigger').click()
    await page.getByRole('option', { name: 'Light (warm)' }).click()
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', COLORS['light-warm'])
  })
})
