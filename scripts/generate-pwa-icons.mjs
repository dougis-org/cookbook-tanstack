/**
 * Generates the My CookBooks PWA icon set from design-system/assets/logo-mark.svg.
 *
 * Usage:  npm run icons:generate        (writes public/icons/*.png and public/apple-touch-icon.png)
 *
 * Output is deterministic (same sharp version => identical bytes). The PNGs are
 * committed; the production build never runs this script. Re-run it only when the
 * brand mark or the dark-theme tokens change, then commit the regenerated files.
 * Favicons are intentionally not regenerated here.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Single source of truth for icon colours; a unit test asserts these match the
// dark-theme --theme-bg / --theme-accent tokens in design-system/tokens/colors-and-type.css.
export const BRAND_BG = '#0f172a'
export const BRAND_ACCENT = '#22d3ee'
const MONOCHROME_FG = '#ffffff'

// Bounding box of logo-mark.svg artwork including stroke widths (64x64 viewBox).
const MARK_BBOX = { cx: 32, cy: 30.5, w: 55 }
const CORNER_RADIUS_RATIO = 14 / 64

async function loadMarkInner(color) {
  const svg = await readFile(join(ROOT, 'design-system/assets/logo-mark.svg'), 'utf8')
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '')
  return inner.replaceAll('currentColor', color)
}

/** Compose a size x size SVG: optional background, mark centred and scaled to markFraction of width. */
function compose({ size, inner, markFraction, background, rounded }) {
  const scale = (size * markFraction) / MARK_BBOX.w
  const tx = size / 2 - MARK_BBOX.cx * scale
  const ty = size / 2 - MARK_BBOX.cy * scale
  let bg = ''
  if (background) {
    const r = rounded ? size * CORNER_RADIUS_RATIO : 0
    bg = `<rect width="${size}" height="${size}" rx="${r}" fill="${background}"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g fill="none" transform="translate(${tx} ${ty}) scale(${scale})">${inner}</g></svg>`
}

const PNG_OPTS = { compressionLevel: 9, adaptiveFiltering: false }

async function render(svg, size, { flatten = false } = {}) {
  let img = sharp(Buffer.from(svg), { density: 72 }).resize(size, size)
  if (flatten) img = img.flatten({ background: BRAND_BG }).removeAlpha()
  return img.png(PNG_OPTS).toBuffer()
}

/** Force every visible pixel to a single RGB so antialiased edges share one colour. */
async function toSingleColour(buf, hex) {
  const alpha = await sharp(buf).ensureAlpha().extractChannel('alpha').raw().toBuffer()
  const { width, height } = await sharp(buf).metadata()
  return sharp({ create: { width, height, channels: 3, background: hex } })
    .joinChannel(alpha, { raw: { width, height, channels: 1 } })
    .png(PNG_OPTS)
    .toBuffer()
}

export async function generateIcons(outDir = join(ROOT, 'public')) {
  const iconsDir = join(outDir, 'icons')
  await mkdir(iconsDir, { recursive: true })

  const accent = await loadMarkInner(BRAND_ACCENT)
  const white = await loadMarkInner(MONOCHROME_FG)
  const files = {}

  // Maskable: 54% mark width keeps the bbox corners inside the 80%-diameter safe circle.
  for (const size of [192, 512]) {
    files[`icon-${size}.png`] = await render(
      compose({ size, inner: accent, markFraction: 0.76, background: BRAND_BG, rounded: true }),
      size,
    )
    files[`icon-maskable-${size}.png`] = await render(
      compose({ size, inner: accent, markFraction: 0.54, background: BRAND_BG }),
      size,
      { flatten: true },
    )
  }

  // 76% width leaves >10% padding even after antialiasing.
  files['apple-touch-icon.png'] = await render(
    compose({ size: 180, inner: accent, markFraction: 0.76, background: BRAND_BG }),
    180,
    { flatten: true },
  )

  files['icon-monochrome-512.png'] = await toSingleColour(
    await render(compose({ size: 512, inner: white, markFraction: 0.6 }), 512),
    MONOCHROME_FG,
  )

  for (const [name, buf] of Object.entries(files)) {
    await writeFile(join(iconsDir, name), buf)
  }
  await writeFile(join(outDir, 'apple-touch-icon.png'), files['apple-touch-icon.png'])
  return Object.keys(files)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const written = await generateIcons()
  console.log(`Generated ${written.length} icons in public/icons and public/apple-touch-icon.png`)
}
