import type { CapacitorConfig } from '@capacitor/cli'

// ---------------------------------------------------------------------------
// Capacitor config — wraps the existing Vite web build into a real native
// Android (and iOS) app. The web assets are the `dist/` folder produced by
// `npm run build`. No web code changes are needed; Capacitor just hosts it in
// a WebView inside a native shell, so offline + localStorage + PWA all work.
// ---------------------------------------------------------------------------

const config: CapacitorConfig = {
  appId: 'com.fiscora.app',
  appName: 'Fiscora',
  webDir: 'dist',
  server: {
    // Let the dev server run on the device/emulator for live debugging.
    androidScheme: 'https',
  },
  plugins: {
    // (Add @capacitor/push-notifications later for real server push.)
  },
}

export default config
