import { GOOGLE_ADSENSE_ACCOUNT } from '@/lib/google-adsense'

export function buildRootHead({ appCss, printCss }: { appCss: string; printCss: string }) {
  return {
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: 'My CookBooks - Recipe Management' },
      { name: 'google-adsense-account', content: GOOGLE_ADSENSE_ACCOUNT },
      // Static default matches the boot background; #763 swaps this for a dynamic value.
      { name: 'theme-color', content: '#0f172a' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: 'My CookBooks' },
      // 'default' stays legible on all four themes; black-translucent would not on light themes.
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
    ],
    links: [
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' as const },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT,WONK@9..144,300..900,0..100,0..1&family=Inter:wght@300;400;500;600;700;800;900&display=swap',
        media: 'print',
        onload: "this.media='all'",
      },
      { rel: 'stylesheet', href: appCss },
      {
        rel: 'stylesheet',
        href: printCss,
        // print.css also wraps rules in @media print; link media keeps it off the render-blocking path.
        media: 'print',
      },
    ],
  }
}
