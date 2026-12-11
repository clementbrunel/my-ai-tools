/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Icônes de sorts/objets : servies par le CDN officiel de Blizzard, mises en cache
// par le service worker pour que l'app reste utilisable hors-ligne.
// `npm run build:preview` : build autonome pour l'artefact d'aperçu (chemins relatifs, sans service worker).
const preview = !!process.env.VITE_PREVIEW

export default defineConfig({
  base: preview ? './' : '/',
  build: preview ? { outDir: 'dist-preview' } : undefined,
  plugins: [
    react(),
    !preview && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'WoW Forever Companion',
        short_name: 'Forever',
        description: 'Compagnon perso pour WoW Forever : tier list, talents, carte, personnages.',
        lang: 'fr',
        theme_color: '#16131a',
        background_color: '#16131a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // cartes du jeu (wowhead) : zones, instances, continents
            urlPattern: /^https:\/\/wow\.zamimg\.com\/images\/wow\/.*\/maps\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'game-maps',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/render\.worldofwarcraft\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'blizzard-icons',
              expiration: { maxEntries: 2000, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/setupTests.ts'],
  },
  server: {
    // Le backend Spring Boot tourne sur 8080 en dev.
    proxy: { '/api': 'http://localhost:8080' },
  },
})
