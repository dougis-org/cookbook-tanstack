import { useEffect } from 'react'
import { registerServiceWorker } from '@/lib/pwa/register-sw'

/** Client-only effect that registers the service worker without blocking render. */
export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    registerServiceWorker()
  }, [])

  return null
}
