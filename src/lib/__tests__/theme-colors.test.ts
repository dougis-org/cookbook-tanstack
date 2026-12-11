// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { THEMES } from '@/contexts/ThemeContext'
import {
  THEME_COLORS,
  applyThemeColor,
  buildThemeInitScript,
  getThemeColor,
} from '@/lib/theme-colors'

const meta = () => document.head.querySelector('meta[name="theme-color"]')

function runInit() {
  new Function(buildThemeInitScript(THEMES.map((t) => t.id), THEME_COLORS))()
}

beforeEach(() => {
  document.head.innerHTML = ''
  document.documentElement.className = ''
  localStorage.clear()
})

describe('THEME_COLORS', () => {
  it('covers every theme and no extras', () => {
    expect(Object.keys(THEME_COLORS).sort()).toEqual(THEMES.map((t) => t.id).sort())
  })

  it('matches --theme-bg in the design-system tokens', () => {
    const css = readFileSync('design-system/tokens/colors-and-type.css', 'utf8')
    for (const { id } of THEMES) {
      const re = new RegExp(`html\\.${id}\\b[^{]*\\{[^}]*?--theme-bg:\\s*(#[0-9a-fA-F]{6})`)
      const m = css.match(re)
      expect(m, `token block for ${id}`).not.toBeNull()
      expect(THEME_COLORS[id].toLowerCase()).toBe(m![1].toLowerCase())
    }
  })
})

describe('getThemeColor', () => {
  it('falls back to dark for unknown ids', () => {
    expect(getThemeColor('bogus')).toBe('#0f172a')
  })
})

describe('applyThemeColor', () => {
  it('creates the meta tag when absent', () => {
    applyThemeColor('light-cool')
    expect(meta()?.getAttribute('content')).toBe('#f1f5f9')
  })

  it('updates an existing meta tag without duplicating', () => {
    document.head.innerHTML = '<meta name="theme-color" content="#0f172a">'
    applyThemeColor('light-warm')
    expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)
    expect(meta()?.getAttribute('content')).toBe('#fffbeb')
  })
})

describe('buildThemeInitScript', () => {
  it.each(THEMES.map((t) => t.id))('applies stored %s class and color', (id) => {
    localStorage.setItem('cookbook-theme', id)
    runInit()
    expect(document.documentElement.className).toBe(id)
    expect(meta()?.getAttribute('content')).toBe(THEME_COLORS[id])
  })

  it('migrates legacy light to light-cool', () => {
    localStorage.setItem('cookbook-theme', 'light')
    runInit()
    expect(document.documentElement.className).toBe('light-cool')
    expect(meta()?.getAttribute('content')).toBe('#f1f5f9')
    expect(localStorage.getItem('cookbook-theme')).toBe('light-cool')
  })

  it('falls back to dark for unknown value', () => {
    localStorage.setItem('cookbook-theme', 'nope')
    runInit()
    expect(document.documentElement.className).toBe('dark')
    expect(meta()?.getAttribute('content')).toBe('#0f172a')
  })

  it('falls back to dark when localStorage throws', () => {
    const orig = Storage.prototype.getItem
    Storage.prototype.getItem = () => {
      throw new Error('blocked')
    }
    try {
      runInit()
    } finally {
      Storage.prototype.getItem = orig
    }
    expect(document.documentElement.className).toBe('dark')
    expect(meta()?.getAttribute('content')).toBe('#0f172a')
  })

  it('hands over to the SSR meta on DOMContentLoaded, leaving exactly one tag', () => {
    localStorage.setItem('cookbook-theme', 'light-warm')
    runInit()
    expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)
    const ssr = document.createElement('meta')
    ssr.name = 'theme-color'
    ssr.content = '#0f172a'
    document.head.appendChild(ssr)
    document.dispatchEvent(new Event('DOMContentLoaded'))
    const all = document.head.querySelectorAll('meta[name="theme-color"]')
    expect(all).toHaveLength(1)
    expect(all[0]).toBe(ssr)
    expect(ssr.getAttribute('content')).toBe('#fffbeb')
  })

  it('escapes < in serialized data', () => {
    const s = buildThemeInitScript(['a</script>'], { 'a</script>': '#000000' } as never)
    expect(s).not.toContain('</script>')
    expect(s).toContain('\\u003c')
  })
})
