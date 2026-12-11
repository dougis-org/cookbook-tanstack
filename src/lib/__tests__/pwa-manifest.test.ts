import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../../..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')

interface Icon {
  src: string
  sizes: string
  purpose?: string
}
const manifest = () => JSON.parse(read('public/manifest.webmanifest'))

function darkThemeBg(css: string): string | undefined {
  const block = css.match(/html\.dark,\s*\[data-theme="dark"\]\s*\{([^}]*)\}/)
  return block?.[1].match(/--theme-bg:\s*(#[0-9a-fA-F]{3,8})/)?.[1]
}

function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  if (Array.isArray(v)) return v.flatMap(strings)
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings)
  return []
}

describe('public/manifest.webmanifest', () => {
  it('is a branded manifest (T1)', () => {
    const m = manifest()
    expect(m.name).toBe('My CookBooks')
    expect(m.short_name).toBe('My CookBooks')
    expect(m.description).toBe('Your Personal Recipe Management System')
    expect(m.start_url).toBeTruthy()
    expect(m.icons.length).toBeGreaterThan(0)
    expect(read('public/manifest.webmanifest')).not.toMatch(/tanstack/i)
  })

  it('removes the template manifest.json (T2)', () => {
    expect(existsSync(resolve(root, 'public/manifest.json'))).toBe(false)
  })

  it('uses origin-relative URLs (T3)', () => {
    const m = manifest()
    expect(m.id).toBe('/')
    expect(m.scope).toBe('/')
    expect(m.start_url).toBe('/?source=pwa')
    for (const s of strings(m)) expect(s).not.toMatch(/^https?:\/\//)
    for (const i of m.icons as Icon[]) expect(i.src.startsWith('/')).toBe(true)
  })

  it('icons exist on disk with required sizes and a maskable one (T4)', () => {
    const icons = manifest().icons as Icon[]
    for (const i of icons) expect(existsSync(resolve(root, 'public', i.src.slice(1)))).toBe(true)
    expect(icons.some((i) => i.sizes === '192x192')).toBe(true)
    expect(icons.some((i) => i.sizes === '512x512')).toBe(true)
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true)
  })

  it('colors mirror the dark --theme-bg token and docs say so (T5)', () => {
    const bg = darkThemeBg(read('design-system/tokens/colors-and-type.css'))
    const m = manifest()
    expect(bg).toBeDefined()
    expect(m.theme_color).toBe(bg)
    expect(m.background_color).toBe(bg)
    expect(read('docs/pwa.md')).toMatch(/--theme-bg/)
  })

  it('display, lang, dir (T6)', () => {
    const m = manifest()
    expect(m.display).toBe('standalone')
    expect(m.lang).toBe('en')
    expect(m.dir).toBe('ltr')
  })

  it('drift guard detects a changed token (T7)', () => {
    const css = read('design-system/tokens/colors-and-type.css')
    const current = darkThemeBg(css)!
    const drifted = current.toLowerCase() === '#000000' ? '#ffffff' : '#000000'
    const changed = css.replace(current, drifted)
    expect(darkThemeBg(changed)).toBe(drifted)
    expect(darkThemeBg(changed)).not.toBe(manifest().theme_color)
  })
})
