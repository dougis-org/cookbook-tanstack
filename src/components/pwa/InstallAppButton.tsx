import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download } from 'lucide-react'
import { useInstallPrompt } from '@/lib/pwa/useInstallPrompt'

interface InstallAppButtonProps {
  className?: string
  onNavigate?: () => void
}

export default function InstallAppButton({ className = '', onNavigate }: InstallAppButtonProps) {
  const { canInstall, isInstalled, isIos, promptInstall } = useInstallPrompt()
  const [dialogOpen, setDialogOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const gotItRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!dialogOpen) return
    gotItRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDialog()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [dialogOpen])

  function closeDialog() {
    setDialogOpen(false)
    triggerRef.current?.focus()
  }

  const showIos = isIos && !isInstalled
  if (isInstalled || (!canInstall && !showIos)) return null

  async function handleClick() {
    if (canInstall) {
      await promptInstall()
      onNavigate?.()
    } else {
      setDialogOpen(true)
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Install App"
        onClick={handleClick}
        className={`install-entry w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[var(--theme-fg)] hover:bg-[var(--theme-surface-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)] ${className}`}
      >
        <Download size={20} aria-hidden="true" />
        <span className="font-medium">Install App</span>
      </button>

      {dialogOpen &&
        createPortal(
        <div
          className="install-dialog-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-black/50"
          onClick={closeDialog}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-dialog-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              // Single focusable control: keep Tab focus on it so the page behind stays unreachable.
              if (e.key === 'Tab') {
                e.preventDefault()
                gotItRef.current?.focus()
              }
            }}
            className="install-dialog bg-[var(--theme-surface-raised)] border border-[var(--theme-border)] rounded-xl shadow-[var(--theme-shadow-md)] p-6 max-w-md w-full mx-4"
          >
            <h2
              id="install-dialog-title"
              className="text-[22px] font-semibold text-[var(--theme-fg)] mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Install App
            </h2>
            <p className="text-[var(--theme-fg-muted)] mb-6">Tap Share, then Add to Home Screen.</p>
            <div className="flex justify-end">
              <button
                ref={gotItRef}
                type="button"
                onClick={closeDialog}
                className="px-4 py-2 bg-[var(--theme-accent)] hover:bg-[var(--theme-accent-hover)] text-white font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)] focus-visible:ring-offset-2"
              >
                Got It
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
