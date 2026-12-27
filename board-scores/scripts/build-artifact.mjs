// Writes dist/artifact.html: public/ inlined into the single page published as the claude.ai artifact.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8')
const FONTS =
  'https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;700;800&family=Germania+One&family=Lilita+One&family=Nunito:wght@400;700;800&display=swap'
const css = read('style.css').replace(/@font-face\s*\{[^}]*\}\s*/g, '')
const html = read('index.html')
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n/g, '')
  .replace('<link rel="stylesheet" href="style.css">', () => `<link rel="stylesheet" href="${FONTS}">\n<style>\n${css}</style>`)
  .replace('<script type="module" src="app.js"></script>', () => `<script type="module">\n${read('app.js')}</script>`)
if (/href="style\.css"|src="app\.js"/.test(html)) throw new Error('index.html changed: update the replacements')
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true })
writeFileSync(new URL('../dist/artifact.html', import.meta.url), html)
