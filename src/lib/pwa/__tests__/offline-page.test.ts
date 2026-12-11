import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const html = readFileSync(resolve(process.cwd(), 'public/offline.html'), 'utf8')

function render(opts: { stored?: string; throws?: boolean } = {}) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const win = {
    localStorage: {
      getItem: (key: string) => {
        if (opts.throws) throw new Error('denied')
        return key === 'cookbook-theme' ? (opts.stored ?? null) : null
      },
    },
  }
  const script = doc.querySelector('script')!.textContent!
  new Function('window', 'document', script)(win, doc)
  return doc
}

describe('offline.html', () => {
  it('T12: has brand, heading, copy, button, reload; self-contained; no emoji', () => {
    expect(html).toContain('My CookBooks')
    expect(html).toContain("You're offline")
    expect(html).toContain('Check your connection and try again.')
    expect(html).toContain('Try Again')
    expect(html).toContain('location.reload()')
    expect(html).not.toMatch(/https?:\/\//)
    expect(html).not.toMatch(/<link[^>]+stylesheet/i)
    expect(html).not.toMatch(/<script[^>]+src=/i)
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u)
  })

  it('T13: applies stored theme', () => {
    const dom = render({ stored: 'light-warm' })
    expect(dom.documentElement.getAttribute('data-theme')).toBe('light-warm')
  })

  it('T13c: defaults to dark when nothing stored', () => {
    expect(render().documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('T13b: ignores invalid stored theme', () => {
    const dom = render({ stored: 'bogus' })
    expect(dom.documentElement.getAttribute('data-theme')).not.toBe('bogus')
  })

  it('T14: throwing localStorage does not break rendering', () => {
    const dom = render({ throws: true })
    expect(dom.querySelector('button')).not.toBeNull()
    expect(dom.documentElement.getAttribute('data-theme')).toBeTruthy()
  })
})

describe('docs/pwa.md', () => {
  it('T25: documents the kill switch and update plan', () => {
    const doc = readFileSync(resolve(process.cwd(), 'docs/pwa.md'), 'utf8')
    expect(doc).toContain('## Service worker')
    expect(doc).toContain('## Kill switch')
    expect(doc).toContain('self.registration.unregister()')
    expect(doc).toContain('#765')
  })
})
