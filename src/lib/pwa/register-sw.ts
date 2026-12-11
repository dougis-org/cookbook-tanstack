const SW_URL = '/sw.js'

function isEnabled(): boolean {
  return import.meta.env.PROD || import.meta.env.VITE_ENABLE_SW === '1'
}

function register(): void {
  navigator.serviceWorker
    .register(SW_URL, { scope: '/' })
    .catch((error: unknown) => {
      console.error('Service worker registration failed', error)
    })
}

/**
 * Registers the service worker after window load. Gated to production builds
 * (or VITE_ENABLE_SW=1 in dev), non-blocking, and never throws.
 */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  if (!isEnabled()) return

  if (document.readyState === 'complete') {
    register()
  } else {
    window.addEventListener('load', register, { once: true })
  }
}
