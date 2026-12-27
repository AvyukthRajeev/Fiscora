/**
 * Automated PWA Version Checker & Instant Hard-Refresh
 *
 * When added to the Home Screen on mobile (iOS/Android), the PWA runs in standalone
 * mode without browser navigation controls (no URL bar, no reload button).
 * This module checks /version.json whenever the app mounts, regains focus, or
 * becomes visible.
 *
 * If a new build timestamp is detected:
 * 1. Purges all caches in window.caches (CacheStorage)
 * 2. Unregisters any active service workers
 * 3. Saves the new build identifier to localStorage
 * 4. Forces an immediate hard reload so the phone instantly displays the new build.
 */

const STORAGE_KEY = 'fiscora_deployed_build'

export async function checkAppVersionAndAutoReload(): Promise<void> {
  if (typeof window === 'undefined') return

  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    })

    if (!res.ok) return

    const data = await res.json()
    const rawBuild = String(data.buildTime || data.version || '')
    const remoteBuild = /^[a-zA-Z0-9._:-]{1,64}$/.test(rawBuild) ? rawBuild : ''
    if (!remoteBuild) return

    const localBuild = localStorage.getItem(STORAGE_KEY)

    // If local build matches remote build, we are completely up-to-date
    if (localBuild && localBuild === remoteBuild) {
      return
    }

    // If there is an existing record that doesn't match, OR if a prior Service Worker
    // is currently controlling the page, perform an immediate hard refresh to apply the new deploy.
    const hasPriorInstallation = Boolean(localBuild) || Boolean(navigator.serviceWorker?.controller)

    localStorage.setItem(STORAGE_KEY, remoteBuild)

    if (hasPriorInstallation) {
      console.log(`[Fiscora AutoUpdate] Deploy detected (${localBuild ?? 'legacy'} -> ${remoteBuild}). Purging caches...`)

      try {
        if ('caches' in window) {
          const cacheNames = await caches.keys()
          await Promise.all(cacheNames.map((name) => caches.delete(name)))
        }
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations()
          for (const reg of registrations) {
            await reg.unregister()
          }
        }
      } catch (e) {
        console.warn('[Fiscora AutoUpdate] Error clearing cache:', e)
      }

      // Hard-replace location to bypass browser memory cache
      window.location.replace(`${window.location.origin}${window.location.pathname}?update=${encodeURIComponent(remoteBuild)}`)
    }
  } catch (err) {
    // Offline or network error: fail silently so offline PWA continues working
    console.debug('[Fiscora AutoUpdate] Offline or network error during version check')
  }
}

export function initAutoUpdateListener(): void {
  // 1. Initial check immediately on script execution
  checkAppVersionAndAutoReload()

  // 2. Check whenever user unlocks phone or switches back to the app
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkAppVersionAndAutoReload()
    }
  })

  // 3. Check on window focus
  window.addEventListener('focus', () => {
    checkAppVersionAndAutoReload()
  })

  // 4. Also poll periodically every 5 minutes while open
  setInterval(checkAppVersionAndAutoReload, 5 * 60 * 1000)
}
