import { test, expect } from '@bgotink/playwright-coverage'

// The default Playwright config blocks service workers so the worker never
// serves offline fallbacks or caches into unrelated specs. Only specs that opt
// in with test.use({ serviceWorkers: 'allow' }) (pwa-service-worker.spec.ts)
// run with a worker.
test('general suite blocks service workers', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html[data-hydrated="true"]')).toBeAttached()
  const registrations = await page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistrations()).length,
  )
  expect(registrations).toBe(0)
})
