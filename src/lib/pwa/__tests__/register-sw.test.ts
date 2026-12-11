import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { registerServiceWorker } from '@/lib/pwa/register-sw'

const setSw = (value: unknown) =>
  Object.defineProperty(navigator, 'serviceWorker', { value, configurable: true })

describe('registerServiceWorker', () => {
  let register: ReturnType<typeof vi.fn>
  beforeEach(() => {
    register = vi.fn(() => Promise.resolve({}))
    setSw({ register })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    Reflect.deleteProperty(navigator, 'serviceWorker')
  })

  it('T15: registers /sw.js at scope / in production', async () => {
    vi.stubEnv('PROD', true)
    registerServiceWorker()
    await Promise.resolve()
    expect(register).toHaveBeenCalledTimes(1)
    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' })
  })

  it('T15b: waits for load when document is still loading', () => {
    vi.stubEnv('PROD', true)
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    registerServiceWorker()
    expect(register).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('load'))
    expect(register).toHaveBeenCalledTimes(1)
  })

  it('T16: dev without flag does nothing and logs no error', () => {
    vi.stubEnv('PROD', false)
    vi.stubEnv('VITE_ENABLE_SW', '')
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    registerServiceWorker()
    expect(register).not.toHaveBeenCalled()
    expect(err).not.toHaveBeenCalled()
  })

  it('T17: VITE_ENABLE_SW=1 registers in dev', () => {
    vi.stubEnv('PROD', false)
    vi.stubEnv('VITE_ENABLE_SW', '1')
    registerServiceWorker()
    expect(register).toHaveBeenCalledTimes(1)
  })

  it('T18: rejection is logged, not thrown', async () => {
    vi.stubEnv('PROD', true)
    register.mockReturnValue(Promise.reject(new Error('boom')))
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => registerServiceWorker()).not.toThrow()
    await new Promise((r) => setTimeout(r, 0))
    expect(err).toHaveBeenCalled()
  })

  it('T19: unsupported browser returns quietly', () => {
    vi.stubEnv('PROD', true)
    Reflect.deleteProperty(navigator, 'serviceWorker')
    expect(() => registerServiceWorker()).not.toThrow()
  })
})
