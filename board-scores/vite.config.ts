import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// base './': the same build is served under /scores/ and inlined in the claude.ai artifact
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { assetsInlineLimit: 0 },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
