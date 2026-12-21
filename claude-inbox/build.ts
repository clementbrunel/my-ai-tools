// Bundles the two content scripts and copies static files into dist/ (load it unpacked in Chrome).
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const watch = process.argv.includes('--watch');
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });

const options: esbuild.BuildOptions = {
  entryPoints: { 'page-hook': 'src/page-hook.ts', content: 'src/content.ts' },
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'chrome111',
  logLevel: 'info',
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
}
