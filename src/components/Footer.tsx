import { Link } from '@tanstack/react-router'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer print:hidden border-t border-[var(--theme-border)] pt-4 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] text-sm text-[var(--theme-fg-subtle)]">
      <p>
        © <span suppressHydrationWarning>{year}</span> My CookBooks{' '}
        <span aria-hidden="true">·</span>{' '}
        <Link to="/terms" className="underline hover:text-[var(--theme-accent)] transition-colors">
          Terms
        </Link>{' '}
        <span aria-hidden="true">·</span>{' '}
        <Link to="/privacy-policy" className="underline hover:text-[var(--theme-accent)] transition-colors">
          Privacy Policy
        </Link>
      </p>
    </footer>
  )
}
