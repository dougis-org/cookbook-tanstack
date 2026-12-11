import { describe, it, expect, vi, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import ServiceWorkerRegistrar from '@/components/pwa/ServiceWorkerRegistrar'

describe('ServiceWorkerRegistrar', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'serviceWorker')
  })

  it('T20: renders nothing and does not register in the test environment', () => {
    const register = vi.fn(() => Promise.resolve({}))
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { register },
      configurable: true,
    })
    const { container } = render(<ServiceWorkerRegistrar />)
    expect(container).toBeEmptyDOMElement()
    expect(register).not.toHaveBeenCalled()
  })
})
