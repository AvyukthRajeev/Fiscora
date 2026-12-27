import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import { useStore } from './store/useStore'
import { ToastHost } from './components/ui/Toast'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import './index.css'

import { registerSW } from 'virtual:pwa-register'
import { initAutoUpdateListener } from './utils/versionCheck'

// Initialize automated PWA update detection & hard-refresh
initAutoUpdateListener()

// ---------------------------------------------------------------------------
// Entry point — also owns the document-level accent theming so the whole app
// (including the body background gradients) reacts to the chosen colour.
// ---------------------------------------------------------------------------

function ThemeBridge() {
  const accentId = useStore((s) => s.preferences.accentId)
  return (
    <AccentSync accentId={accentId} />
  )
}

function AccentSync({ accentId }: { accentId: string }) {
  React.useEffect(() => {
    document.documentElement.setAttribute('data-accent', accentId)
  }, [accentId])
  return null
}

// Active PWA registration & update manager — auto-reloads when an update installs
function PWARegistration() {
  React.useEffect(() => {
    let refreshing = false
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true
          window.location.reload()
        }
      })
    }

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        updateSW(true)
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return

        const checkForUpdate = () => {
          registration.update().catch(() => {})
        }

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            checkForUpdate()
          }
        })

        // Check on focus / resume
        window.addEventListener('focus', checkForUpdate)
        // Check periodically every 10 minutes
        setInterval(checkForUpdate, 10 * 60 * 1000)
      },
    })
  }, [])
  return null
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeBridge />
      <App />
      <ToastHost />
      <PWARegistration />
    </ErrorBoundary>
  </React.StrictMode>,
)
