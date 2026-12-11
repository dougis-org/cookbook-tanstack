import { useCallback, useEffect, useRef, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable'

export function isIosSafari(ua: string, platform: string, maxTouchPoints: number): boolean {
  const isIosDevice =
    /iPhone|iPad|iPod/.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1)
  return isIosDevice && !/CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|Line\/|GSA\/|Twitter|MicroMessenger|Snapchat/.test(ua)
}

export function useInstallPrompt() {
  const [state, setState] = useState({ canInstall: false, isInstalled: false, isIos: false })
  const deferred = useRef<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const mql = window.matchMedia?.('(display-mode: standalone)')
    const standalone =
      mql?.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    setState((s) => ({
      ...s,
      isInstalled: standalone,
      isIos: isIosSafari(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
    }))

    const onPrompt = (e: Event) => {
      e.preventDefault()
      deferred.current = e as BeforeInstallPromptEvent
      setState((s) => ({ ...s, canInstall: true }))
    }
    const onInstalled = () => {
      deferred.current = null
      setState((s) => ({ ...s, isInstalled: true, canInstall: false }))
    }
    const onDisplayMode = (e: { matches: boolean }) => {
      if (e.matches) onInstalled()
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    mql?.addEventListener?.('change', onDisplayMode)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      mql?.removeEventListener?.('change', onDisplayMode)
    }
  }, [])

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    const event = deferred.current
    if (!event) return 'unavailable'
    deferred.current = null
    setState((s) => ({ ...s, canInstall: false }))
    await event.prompt()
    const { outcome } = await event.userChoice
    return outcome
  }, [])

  return { ...state, promptInstall }
}
