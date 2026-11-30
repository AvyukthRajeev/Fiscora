import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

import fs from 'fs'
import path from 'path'

function versionPlugin() {
  const buildTime = Date.now()
  return {
    name: 'version-generator',
    buildStart() {
      const versionData = JSON.stringify({ version: '1.1.0', buildTime }, null, 2)
      const publicPath = path.resolve(__dirname, 'public/version.json')
      fs.writeFileSync(publicPath, versionData)
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: '1.1.0', buildTime }, null, 2),
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    versionPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      // App works fully offline — cached shell + on-device localStorage data.
      // Firestore sync (when online) layers on top automatically.
      includeAssets: ['fiscora-mark.svg', 'apple-touch-icon.png', 'assets/og.svg'],
      manifest: {
        name: 'Fiscora · Student Money Companion',
        short_name: 'Fiscora',
        description:
          'Track pocket money, understand spending and build better money habits — works offline, on your phone.',
        theme_color: '#0B0F14',
        background_color: '#0B0F14',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['finance', 'productivity', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,png,ico}'],
        globIgnores: ['**/version.json'],
        // Never cache Firebase / API / version.json endpoints
        navigateFallbackDenylist: [/^\/__/, /^\/api/, /version\.json/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          'vendor-charts': ['recharts'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
})
