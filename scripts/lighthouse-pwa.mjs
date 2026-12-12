// Installability check via Lighthouse against a running production server.
// Usage: APP_URL=http://localhost:3000 npm run lighthouse:pwa
// Pinned to Lighthouse 11: v12 removed the PWA category and its installability audit.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.env.APP_URL ?? 'http://localhost:3000'
const out = join(mkdtempSync(join(tmpdir(), 'lh-pwa-')), 'report.json')

execFileSync(
  'npx',
  [
    '--yes',
    'lighthouse@11.7.1',
    url,
    '--only-categories=pwa',
    '--output=json',
    `--output-path=${out}`,
    '--chrome-flags=--headless=new --no-sandbox',
    '--quiet',
  ],
  { stdio: 'inherit' },
)

const report = JSON.parse(readFileSync(out, 'utf8'))
const audit = report.audits?.['installable-manifest']
if (!audit) {
  console.error('installable-manifest audit missing from the Lighthouse report')
  process.exit(1)
}
console.log(`installable-manifest: score ${audit.score} (${audit.displayValue ?? 'no details'})`)
if (audit.score !== 1) {
  console.error('Not installable. Failing items:', JSON.stringify(audit.details?.debugData ?? audit.details ?? {}))
  process.exit(1)
}
