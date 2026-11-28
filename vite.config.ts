/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const demo = mode === 'demo'
  // Unterpfad fürs Hosting, z. B. BASE_PATH=/Rezepteapp/ für GitHub Pages
  const base = process.env.BASE_PATH ?? '/'
  return {
  // Demo-Build (z. B. als Artifact): relative Pfade, kein Service Worker
  base: demo ? './' : base,
  build: demo ? { outDir: 'dist-demo' } : undefined,
  resolve: {
    alias: [
      // Demo: Claude-SDK durch Platzhalter ersetzen (externe Aufrufe sind dort gesperrt)
      ...(demo ? [{ find: /^\.\/claude$/, replacement: fileURLToPath(new URL('./src/demo/claude-stub.ts', import.meta.url)) }] : []),
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      disable: demo,
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Rezepte – Meine Sammlung',
        short_name: 'Rezepte',
        description: 'Deine persönliche Rezeptsammlung – offline, mit KI-Unterstützung.',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF8D1',
        theme_color: '#15131C',
        categories: ['food', 'lifestyle'],
        shortcuts: [
          { name: 'Neues Rezept', short_name: 'Neu', url: `${base}add`, icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Einkaufsliste', short_name: 'Einkauf', url: `${base}shopping`, icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: `${base}index.html`,
        // Schriften nur in den genutzten Zeichensätzen vorab laden
        globIgnores: ['**/*-cyrillic*', '**/*-greek*', '**/*-vietnamese*'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'node',
  },
}
})
