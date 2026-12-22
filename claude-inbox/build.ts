// Bundles the two content scripts and copies static files into dist/ (load it unpacked in Chrome).
// `--preview` instead builds the static demo page (preview/, fictitious data) into dist-preview/.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const watch = process.argv.includes('--watch');
const preview = process.argv.includes('--preview');
const outdir = preview ? 'dist-preview' : 'dist';
rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });
if (preview) cpSync('preview/index.html', `${outdir}/index.html`);
else {
  cpSync('public', outdir, { recursive: true });
  // The version is written once, in package.json.
  const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  const manifest = { ...read('public/manifest.json'), version: read('package.json').version };
  writeFileSync(`${outdir}/manifest.json`, JSON.stringify(manifest, null, 2));
}

const options: esbuild.BuildOptions = {
  entryPoints: preview ? { preview: 'preview/preview.ts' } : { 'page-hook': 'src/page-hook.ts', content: 'src/content.ts' },
  outdir,
  bundle: true,
  format: 'iife',
  target: 'chrome111',
  logLevel: 'info',
  define: preview
    ? {
        PREVIEW_COMMIT: JSON.stringify(process.env.PREVIEW_COMMIT ?? ''),
        PREVIEW_BUILT: JSON.stringify(process.env.PREVIEW_BUILT ?? ''),
      }
    : {},
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
}
