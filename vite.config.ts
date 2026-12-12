import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Two builds from one codebase:
//   default  → dist/         (PWA, service worker precaches every asset for offline use)
//   single   → dist-single/  (everything inlined into one index.html, opens via file://)
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    plugins: [
      react(),
      single
        ? viteSingleFile()
        : VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',
            includeAssets: ['icon.svg', 'icons/*.png'],
            manifest: {
              name: 'EON',
              short_name: 'EON',
              description: 'Narowal ki apni app — Food · Mart · Services',
              start_url: './',
              scope: './',
              display: 'standalone',
              theme_color: '#0B0D10',
              background_color: '#0B0D10',
              icons: [
                { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icons/icon-1024.png', sizes: '1024x1024', type: 'image/png' },
                { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2,webmanifest}'],
              maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
              navigateFallback: 'index.html',
              cleanupOutdatedCaches: true,
            },
          }),
    ],
    build: single
      ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000, cssCodeSplit: false }
      : { outDir: 'dist' },
  }
})
