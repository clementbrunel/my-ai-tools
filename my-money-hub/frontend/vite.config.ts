import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// `npm run build:preview`: standalone build for the claude.ai preview artifact of `main`
// (relative paths, hash routing, in-browser mock API — see src/preview/).
const preview = !!process.env.VITE_PREVIEW
const routerShim = fileURLToPath(new URL('./src/preview/router.ts', import.meta.url))

/** Swaps BrowserRouter for HashRouter without touching the app code. */
function previewRouter(): Plugin {
  return {
    name: 'preview-hash-router',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === 'react-router-dom' && importer !== routerShim) return routerShim
      return null
    },
  }
}

export default defineConfig({
  base: preview ? './' : '/',
  build: preview ? { outDir: 'dist-preview', target: 'es2022' } : undefined,
  plugins: [react(), preview && previewRouter()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost/',
      },
    },
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
  cacheDir: 'node_modules/.vite',
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8091',
        changeOrigin: true,
      },
    },
  },
})
