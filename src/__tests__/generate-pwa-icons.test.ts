// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync, rmSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
// @ts-expect-error plain .mjs script without types
import { generateIcons, BRAND_BG, BRAND_ACCENT } from '../../scripts/generate-pwa-icons.mjs'

const ICONS: Record<string, number> = {
  'icon-192.png': 192,
  'icon-512.png': 512,
  'icon-maskable-192.png': 192,
  'icon-maskable-512.png': 512,
  'apple-touch-icon.png': 180,
  'icon-monochrome-512.png': 512,
}

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

async function raw(file: string) {
  const { data, info } = await sharp(file).raw().ensureAlpha().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}

const px = (r: { data: Buffer; w: number }, x: number, y: number) => {
  const i = (y * r.w + x) * 4
  return [r.data[i], r.data[i + 1], r.data[i + 2], r.data[i + 3]]
}

let dirA: string
let dirB: string

beforeAll(async () => {
  dirA = mkdtempSync(join(tmpdir(), 'pwa-icons-a-'))
  dirB = mkdtempSync(join(tmpdir(), 'pwa-icons-b-'))
  await generateIcons(dirA)
  await generateIcons(dirB)
}, 60_000)

afterAll(() => {
  rmSync(dirA, { recursive: true, force: true })
  rmSync(dirB, { recursive: true, force: true })
})

describe('generated files', () => {
  it.each(Object.entries(ICONS))('%s has exact dimensions', async (name, size) => {
    const meta = await sharp(join(dirA, 'icons', name)).metadata()
    expect(meta.width).toBe(size)
    expect(meta.height).toBe(size)
  })

  it('root apple-touch-icon is byte-identical to icons/ copy', () => {
    expect(readFileSync(join(dirA, 'apple-touch-icon.png')).equals(readFileSync(join(dirA, 'icons', 'apple-touch-icon.png')))).toBe(true)
  })
})

describe.each([192, 512])('maskable %i', (size) => {
  const file = () => join(dirA, 'icons', `icon-maskable-${size}.png`)

  it('is opaque with brand background at corners', async () => {
    const r = await raw(file())
    for (const [x, y] of [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]]) {
      expect(px(r, x, y)).toEqual([...hexToRgb(BRAND_BG), 255])
    }
  })

  it('has artwork only inside the central 66% square and 80%-diameter circle, and some artwork exists', async () => {
    const r = await raw(file())
    const bg = hexToRgb(BRAND_BG)
    const margin = Math.floor((size * 0.34) / 2)
    let artwork = 0
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p = px(r, x, y)
        const isBg = p[0] === bg[0] && p[1] === bg[1] && p[2] === bg[2]
        if (!isBg) {
          artwork++
          expect(x >= margin && x < size - margin && y >= margin && y < size - margin).toBe(true)
          expect(Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2)).toBeLessThanOrEqual(size * 0.4)
        }
      }
    }
    expect(artwork).toBeGreaterThan(0)
  })
})

describe('apple touch icon', () => {
  it('has no alpha channel', async () => {
    const meta = await sharp(join(dirA, 'icons', 'apple-touch-icon.png')).metadata()
    expect(meta.hasAlpha).toBe(false)
    expect(meta.channels).toBe(3)
  })

  it('has background in the outer 10% band', async () => {
    const r = await raw(join(dirA, 'icons', 'apple-touch-icon.png'))
    const bg = hexToRgb(BRAND_BG)
    const band = Math.floor(r.w * 0.1)
    for (let y = 0; y < r.h; y++) {
      for (let x = 0; x < r.w; x++) {
        if (x < band || x >= r.w - band || y < band || y >= r.h - band) {
          expect(px(r, x, y).slice(0, 3)).toEqual(bg)
        }
      }
    }
  })
})

describe('monochrome icon', () => {
  it('is single-colour on transparency', async () => {
    const r = await raw(join(dirA, 'icons', 'icon-monochrome-512.png'))
    expect(px(r, 0, 0)[3]).toBe(0)
    expect(px(r, 511, 511)[3]).toBe(0)
    let first: number[] | null = null
    let opaque = 0
    for (let i = 0; i < r.data.length; i += 4) {
      if (r.data[i + 3] > 0) {
        opaque++
        const rgb = [r.data[i], r.data[i + 1], r.data[i + 2]]
        first ??= rgb
        expect(rgb).toEqual(first)
      }
    }
    expect(opaque).toBeGreaterThan(0)
  })
})

describe('colour constants', () => {
  it('match dark-theme tokens', () => {
    const css = readFileSync(join(process.cwd(), 'design-system/tokens/colors-and-type.css'), 'utf8')
    const bg = /--theme-bg:\s*(#[0-9a-fA-F]{6})/.exec(css)?.[1]
    const accent = /--theme-accent:\s*(#[0-9a-fA-F]{6})/.exec(css)?.[1]
    expect(BRAND_BG.toLowerCase()).toBe(bg?.toLowerCase())
    expect(BRAND_ACCENT.toLowerCase()).toBe(accent?.toLowerCase())
  })
})

describe('determinism', () => {
  it('two runs produce identical bytes', () => {
    const files = readdirSync(join(dirA, 'icons'))
    expect(files.sort()).toEqual(Object.keys(ICONS).sort())
    for (const f of files) {
      expect(readFileSync(join(dirA, 'icons', f)).equals(readFileSync(join(dirB, 'icons', f)))).toBe(true)
    }
  })
})
