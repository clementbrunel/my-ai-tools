import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { contentVersion } from '../scripts/stamp.mjs'

const root = new URL('../public/', import.meta.url)
const read = (f) => readFileSync(new URL(f, root), 'utf8')
const precached = [
  ...read('sw.js')
    .match(/const FILES = \[([^\]]*)\]/)[1]
    .matchAll(/'([^']+)'/g),
].map((m) => m[1])

test('every precached file exists (one missing file makes the whole install fail)', () => {
  for (const f of precached) assert.ok(existsSync(new URL(f, root)), f)
})

test('every shipped file is precached, so the app works offline', () => {
  const shipped = readdirSync(root, { recursive: true }).filter((f) => statSync(new URL(f, root)).isFile())
  for (const f of shipped) if (f !== 'sw.js') assert.ok(precached.includes(f), f)
})

test('the manifest is installable', () => {
  const m = JSON.parse(read('manifest.webmanifest'))
  assert.equal(m.display, 'standalone')
  // Browsers resolve id against the origin, not the folder: './' would claim the identity of the whole site
  assert.equal(m.id, '/scores/')
  for (const size of ['192x192', '512x512']) assert.ok(m.icons.some((i) => i.sizes === size))
  for (const i of m.icons) assert.ok(precached.includes(i.src), i.src)
})

test('the service worker version matches the files (run `npm run stamp`)', () => {
  assert.equal(read('sw.js').match(/const VERSION = '([^']*)'/)[1], contentVersion())
})
