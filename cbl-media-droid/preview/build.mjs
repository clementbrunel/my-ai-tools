// Builds the static web preview of the app: a reproduction of its screens, not the app itself.
//
//   node cbl-media-droid/preview/build.mjs <out-dir>
//
// Texts, colours, icons, sizes and the launcher banner are read from the Android resources, so they
// follow the app by themselves. The behaviour (keys, screens) is rewritten by hand in template.html:
// when BrowserActivity.kt or ViewerActivity.kt changes, update it too.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const res = join(here, '../app/src/main/res');
const out = resolve(process.argv[2] ?? join(here, 'dist'));
const read = (path) => readFileSync(join(res, path), 'utf8').replace(/<!--[\s\S]*?-->/g, '');

const unescapeXml = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const unescapeAndroid = (s) => unescapeXml(s).replace(/\\n/g, '\n').replace(/\\(['"@?])/g, '$1');

const values = (xml, tag) =>
  Object.fromEntries([...xml.matchAll(new RegExp(`<${tag} name="(\\w+)"[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => [m[1], m[2]]));

const strings = Object.fromEntries(
  Object.entries(values(read('values/strings.xml'), 'string')).map(([k, v]) => [k, unescapeAndroid(v)]),
);
const colors = values(read('values/styles.xml'), 'color');

/** Attributes of every view of a layout, by id; the first element is "root". */
function layout(name) {
  const views = {};
  for (const [, body] of read(`layout/${name}.xml`).matchAll(/<[\w.]+((?:\s+[\w:]+="[^"]*")+)\s*\/?>/g)) {
    const attrs = Object.fromEntries(
      [...body.matchAll(/(?:android:)(\w+)="([^"]*)"/g)].map((m) => [m[1].replace(/^layout_/, ''), m[2]]),
    );
    views.root ??= attrs;
    if (attrs.id) views[attrs.id.replace('@+id/', '')] = attrs;
  }
  return views;
}

function icon(name) {
  const xml = read(`drawable/${name}.xml`);
  const attr = (key) => {
    const found = xml.match(new RegExp(`android:${key}="([^"]*)"`));
    if (!found) throw new Error(`${name}.xml: no ${key}`);
    return found[1];
  };
  return `<svg viewBox="0 0 ${attr('viewportWidth')} ${attr('viewportHeight')}" width="${parseFloat(attr('width'))}" height="${parseFloat(attr('height'))}"><path fill="${attr('fillColor')}" d="${attr('pathData')}"/></svg>`;
}

const app = {
  strings,
  colors,
  layouts: { browser: layout('activity_browser'), tile: layout('tile'), viewer: layout('activity_viewer') },
  icons: { drive: icon('ic_drive'), folder: icon('ic_folder'), play: icon('ic_play') },
  banner: `data:image/png;base64,${readFileSync(join(res, 'drawable-xhdpi/banner.png')).toString('base64')}`,
  source: process.env.PREVIEW_SOURCE ?? '',
};

const template = readFileSync(join(here, 'template.html'), 'utf8');
mkdirSync(out, { recursive: true });
writeFileSync(
  join(out, 'index.html'),
  template.replace('/*APP*/ null', () => JSON.stringify(app).replace(/</g, '\\u003c')),
);
console.log(join(out, 'index.html'));
