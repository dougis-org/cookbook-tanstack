import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SW_PATH = resolve(process.cwd(), 'public/sw.js')
const ORIGIN = 'https://cookbook.test'

type Handler = (event: any) => void

function loadSw() {
  // Fresh module each time so the fake `self` registrations don't leak.
  const handlers: Record<string, Handler> = {}
  const fakeSelf = {
    addEventListener: (type: string, fn: Handler) => {
      handlers[type] = fn
    },
    skipWaiting: vi.fn(() => Promise.resolve()),
    clients: { claim: vi.fn(() => Promise.resolve()) },
    location: { origin: ORIGIN },
  }
  ;(globalThis as any).self = fakeSelf
  // package.json is "type": "module", so evaluate the classic script directly.
  const module_ = { exports: {} as any }
  new Function('self', 'module', readFileSync(SW_PATH, 'utf8'))(fakeSelf, module_)
  const mod = module_.exports
  return { mod, handlers, fakeSelf }
}

const req = (url: string, init: Partial<{ method: string; mode: string }> = {}) => ({
  url: url.startsWith('http') ? url : ORIGIN + url,
  method: init.method ?? 'GET',
  mode: init.mode ?? 'navigate',
})

function makeCaches(initial: Record<string, Map<string, unknown>> = {}) {
  const store = new Map(Object.entries(initial))
  const cache = (name: string) => {
    if (!store.has(name)) store.set(name, new Map())
    const m = store.get(name)!
    return {
      put: vi.fn(),
      addAll: vi.fn(),
      add: vi.fn(async (url: string) => {
        m.set(url, 'resp')
      }),
    }
  }
  return {
    store,
    open: vi.fn(async (name: string) => cache(name)),
    keys: vi.fn(async () => [...store.keys()]),
    delete: vi.fn(async (name: string) => store.delete(name)),
    match: vi.fn(async (url: string) => `cached:${url}`),
  }
}

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('shouldHandle', () => {
  it('T1: false for POST, /api, /_server, cross-origin, non-navigate', () => {
    const { mod } = loadSw()
    const h = (r: any) => mod.shouldHandle(r, ORIGIN)
    expect(h(req('/recipes', { method: 'POST' }))).toBe(false)
    expect(h(req('/api/x', { mode: 'cors' }))).toBe(false)
    expect(h(req('/_server/y', { mode: 'cors' }))).toBe(false)
    expect(h(req('https://fonts.googleapis.com/css', { mode: 'cors' }))).toBe(false)
    expect(h(req('https://pagead2.googlesyndication.com/x.js', { mode: 'no-cors' }))).toBe(false)
    expect(h(req('/assets/app.js', { mode: 'no-cors' }))).toBe(false)
  })

  it('T2: true for same-origin GET navigate', () => {
    const { mod } = loadSw()
    expect(mod.shouldHandle(req('/recipes'), ORIGIN)).toBe(true)
    expect(mod.shouldHandle(req('/'), ORIGIN)).toBe(true)
  })

  it('T3: navigations to /api and /_server fall through', () => {
    const { mod } = loadSw()
    expect(mod.shouldHandle(req('/api/x'), ORIGIN)).toBe(false)
    expect(mod.shouldHandle(req('/_server/y'), ORIGIN)).toBe(false)
    expect(mod.shouldHandle(req('/_server'), ORIGIN)).toBe(false)
  })

  it('T4: file is a classic script (no ESM) and exports under module guard', () => {
    const src = readFileSync(SW_PATH, 'utf8')
    expect(src).not.toMatch(/^\s*(import|export)\s/m)
    expect(src).toMatch(/typeof module !== 'undefined'/)
    expect(loadSw().mod.CACHE).toBe('cookbook-shell-v1')
  })
})

describe('install', () => {
  it('T5: skipWaiting and precaches only offline page and icon', async () => {
    const { handlers, fakeSelf } = loadSw()
    const caches = makeCaches()
    ;(globalThis as any).caches = caches
    let p: Promise<unknown> = Promise.resolve()
    handlers.install({ waitUntil: (x: Promise<unknown>) => (p = x) })
    await p
    expect(fakeSelf.skipWaiting).toHaveBeenCalled()
    expect(caches.open).toHaveBeenCalledWith('cookbook-shell-v1')
    expect([...caches.store.get('cookbook-shell-v1')!.keys()].sort()).toEqual(
      ['/logo192.png', '/offline.html'].sort(),
    )
  })

  it('T6: icon failure does not abort install', async () => {
    const { handlers } = loadSw()
    const caches = makeCaches()
    caches.open = vi.fn(async () => ({
      add: vi.fn(async (url: string) => {
        if (url !== '/offline.html') throw new TypeError('icon missing')
      }),
    })) as any
    ;(globalThis as any).caches = caches
    let p: Promise<unknown> = Promise.resolve()
    handlers.install({ waitUntil: (x: Promise<unknown>) => (p = x) })
    await expect(p).resolves.not.toThrow()
  })
})

describe('activate', () => {
  it('T7: deletes stale cookbook-* caches, keeps others, claims clients', async () => {
    const { handlers, fakeSelf } = loadSw()
    const caches = makeCaches({
      'cookbook-shell-v0': new Map(),
      'cookbook-shell-v1': new Map(),
      'other-cache': new Map(),
    })
    ;(globalThis as any).caches = caches
    let p: Promise<unknown> = Promise.resolve()
    handlers.activate({ waitUntil: (x: Promise<unknown>) => (p = x) })
    await p
    expect(caches.delete).toHaveBeenCalledWith('cookbook-shell-v0')
    expect(caches.delete).not.toHaveBeenCalledWith('other-cache')
    expect(caches.delete).not.toHaveBeenCalledWith('cookbook-shell-v1')
    expect(fakeSelf.clients.claim).toHaveBeenCalled()
  })
})

describe('fetch', () => {
  async function run(request: any, fetchImpl: () => Promise<unknown>) {
    const { handlers } = loadSw()
    const caches = makeCaches()
    ;(globalThis as any).caches = caches
    ;(globalThis as any).fetch = vi.fn(fetchImpl)
    let responded: Promise<unknown> | undefined
    const respondWith = vi.fn((p: Promise<unknown>) => (responded = p))
    handlers.fetch({ request, respondWith })
    return { respondWith, result: responded && (await responded), caches }
  }

  it('T8: network rejection returns cached /offline.html', async () => {
    const { result, caches } = await run(req('/recipes'), () =>
      Promise.reject(new TypeError('Failed to fetch')),
    )
    expect(result).toBe('cached:/offline.html')
    expect(caches.match).toHaveBeenCalledWith('/offline.html')
  })

  it('T9: successful response returned as-is', async () => {
    const resp = { ok: true, status: 200 }
    const { result } = await run(req('/recipes'), () => Promise.resolve(resp))
    expect(result).toBe(resp)
  })

  it('T10: 500 passes through', async () => {
    const resp = { ok: false, status: 500 }
    const { result } = await run(req('/recipes'), () => Promise.resolve(resp))
    expect(result).toBe(resp)
  })

  it('T11: never calls cache.put and ignores non-handled requests', async () => {
    const { respondWith, caches } = await run(req('/api/x', { mode: 'cors' }), () =>
      Promise.resolve({ ok: true }),
    )
    expect(respondWith).not.toHaveBeenCalled()
    const r2 = await run(req('/recipes'), () => Promise.resolve({ ok: true }))
    for (const c of await Promise.all(
      r2.caches.open.mock.results.map((x: any) => x.value),
    ))
      expect(c.put).not.toHaveBeenCalled()
    expect(caches.open).not.toHaveBeenCalled()
    expect(readFileSync(SW_PATH, 'utf8')).not.toMatch(/\.put\(/)
  })
})
