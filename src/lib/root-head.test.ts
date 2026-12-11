import { describe, it, expect } from 'vitest'
import { buildRootHead } from '@/lib/root-head'

type Head = {
  meta: Array<Record<string, string>>
  links: Array<Record<string, string>>
}
const head = () => buildRootHead({ appCss: '/a.css', printCss: '/p.css' }) as unknown as Head
const metas = (name: string) => head().meta.filter((m) => m.name === name)
const links = (rel: string) => head().links.filter((l) => l.rel === rel)

describe('root head', () => {
  it('has one manifest and one apple-touch-icon link', () => {
    expect(links('manifest').map((l) => l.href)).toEqual(['/manifest.webmanifest'])
    expect(links('apple-touch-icon').map((l) => l.href)).toEqual(['/icons/apple-touch-icon.png'])
  })

  it('has svg and 32px png icon links once each', () => {
    const icons = links('icon')
    expect(icons.filter((l) => l.href === '/favicon.svg')).toHaveLength(1)
    expect(icons.filter((l) => l.href === '/favicon-32.png')).toHaveLength(1)
  })

  it('has platform meta exactly once', () => {
    expect(metas('theme-color').map((m) => m.content)).toEqual(['#0f172a'])
    expect(metas('mobile-web-app-capable')).toHaveLength(1)
    expect(metas('apple-mobile-web-app-capable')).toHaveLength(1)
    expect(metas('apple-mobile-web-app-title').map((m) => m.content)).toEqual(['My CookBooks'])
    expect(head().meta.filter((m) => 'title' in m)).toHaveLength(1)
  })

  it('uses the default status bar style', () => {
    expect(metas('apple-mobile-web-app-status-bar-style').map((m) => m.content)).toEqual(['default'])
  })

  it('has a single viewport meta with viewport-fit=cover', () => {
    const v = metas('viewport')
    expect(v).toHaveLength(1)
    expect(v[0].content).toContain('viewport-fit=cover')
  })
})
