// Writes dist/sw.js: the service worker precaches every built file, under a version that changes with their content.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const files = readdirSync(dist, { recursive: true })
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => f !== 'sw.js' && statSync(new URL(f, dist)).isFile())
  .sort()
const template = readFileSync(new URL('sw.template.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(template)
for (const f of files) hash.update(f).update(readFileSync(new URL(f, dist)))

const sw = template
  .replace('__VERSION__', hash.digest('hex').slice(0, 12))
  .replace("'__FILES__'", () => files.map((f) => JSON.stringify(f)).join(', '))
if (sw.includes('__FILES__') || !files.includes('index.html')) throw new Error('sw.js was not generated')
writeFileSync(new URL('sw.js', dist), sw)
console.log(`dist/sw.js: ${files.length} files`)
