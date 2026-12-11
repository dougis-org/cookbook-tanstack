import { test, expect } from '@bgotink/playwright-coverage'
import { gotoAndWaitForHydration } from './helpers/app'

// Dispatches a synthetic beforeinstallprompt that records prompt() calls.
async function dispatchInstallPrompt(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>
      userChoice: Promise<{ outcome: string }>
    }
    ;(window as unknown as { __promptCalls: number }).__promptCalls = 0
    e.prompt = async () => {
      ;(window as unknown as { __promptCalls: number }).__promptCalls++
    }
    e.userChoice = Promise.resolve({ outcome: 'accepted' })
    window.dispatchEvent(e)
  })
}

test.describe('PWA install entry', () => {
  test('T22: shows Install App on beforeinstallprompt and calls prompt()', async ({ page }) => {
    await gotoAndWaitForHydration(page, '/')
    await page.getByLabel('Open menu').click()
    await expect(page.getByRole('button', { name: 'Install App' })).toHaveCount(0)

    await dispatchInstallPrompt(page)
    const button = page.getByRole('button', { name: 'Install App' })
    await expect(button).toBeVisible()
    await button.click()

    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __promptCalls: number }).__promptCalls))
      .toBe(1)
    await page.getByLabel('Open menu').click()
    await expect(page.getByRole('button', { name: 'Install App' })).toHaveCount(0)
  })

  test('T23: standalone display mode hides the entry', async ({ page }) => {
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window)
      window.matchMedia = (q: string) =>
        q.includes('display-mode: standalone')
          ? ({
              matches: true,
              media: q,
              addEventListener() {},
              removeEventListener() {},
              addListener() {},
              removeListener() {},
              dispatchEvent: () => false,
              onchange: null,
            } as MediaQueryList)
          : original(q)
    })
    await gotoAndWaitForHydration(page, '/')
    await dispatchInstallPrompt(page)
    await page.getByLabel('Open menu').click()
    await expect(page.getByRole('button', { name: 'Install App' })).toHaveCount(0)
  })
})
