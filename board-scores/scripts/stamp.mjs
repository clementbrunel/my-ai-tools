// Writes the content hash of the precached files into public/sw.js, so installed apps detect a new version.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const root = new URL('../public/', import.meta.url)
const sw = new URL('sw.js', root)

export function contentVersion() {
  const list = readFileSync(sw, 'utf8').match(/const FILES = \[([^\]]*)\]/)[1]
  const hash = createHash('sha256')
  for (const [, f] of list.matchAll(/'([^']+)'/g)) if (f !== './') hash.update(f).update(readFileSync(new URL(f, root)))
  return hash.digest('hex').slice(0, 12)
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href)
  writeFileSync(
    sw,
    readFileSync(sw, 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${contentVersion()}'`),
  )
