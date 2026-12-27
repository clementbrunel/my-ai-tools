// Writes dist-artifact/index.html: the build inlined into the single page published as the claude.ai artifact.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = (f) => readFileSync(new URL(`../dist/${f}`, import.meta.url), 'utf8')
const once = (text, pattern, replacement) => {
  if (!text.match(pattern) || text.replace(pattern, '').match(pattern))
    throw new Error(`index.html changed: ${pattern} should be there once`)
  return text.replace(pattern, replacement)
}
const page = read('index.html')
const asset = (pattern) => page.match(pattern)?.[1] ?? ''
const script = /<script type="module"[^>]* src="\.\/([^"]+)"><\/script>\s*/
const stylesheet = /<link rel="stylesheet"[^>]* href="\.\/([^"]+)">\s*/

// The artifact cannot load our font files: ask Google Fonts for the same families and weights
const families = {}
const css = read(asset(stylesheet)).replace(/@font-face\s*\{([^}]*)\}\s*/g, (_, face) => {
  const family = face.match(/font-family:\s*"?([^;"]+)"?/)[1]
  ;(families[family] ??= new Set()).add(face.match(/font-weight:\s*(\d+)/)[1])
  return ''
})
const query = Object.entries(families).map(
  ([f, weights]) => `family=${f.replaceAll(' ', '+')}:wght@${[...weights].sort().join(';')}`,
)
const fonts = `https://fonts.googleapis.com/css2?${query.join('&')}&display=swap`
// Text that would close the inline script
const js = read(asset(script))
  .replace(/<\/(script)/gi, '<\\/$1')
  .replaceAll('<!--', '<\\!--')

let html = once(page, script, '')
html = once(html, stylesheet, () => `<link rel="stylesheet" href="${fonts}">\n<style>${css}</style>\n`)
html = html.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g, '')
html = once(html, '</body>', () => `<script type="module">${js}</script></body>`)
mkdirSync(new URL('../dist-artifact/', import.meta.url), { recursive: true })
writeFileSync(new URL('../dist-artifact/index.html', import.meta.url), html)
console.log(fonts)
