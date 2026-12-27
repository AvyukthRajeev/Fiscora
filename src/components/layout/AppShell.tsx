import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getRedirectResult } from 'firebase/auth'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { MoreSheet } from './MoreSheet'
import { useStore } from '../../store/useStore'
import { useAuth } from '../../hooks/useAuth'
import { DashboardSkeleton } from '../ui/Skeleton'
import { Background } from '../ui/Background'
import { Onboarding } from '../../pages/Onboarding'
import { Login } from '../../pages/Login'
import { auth } from '../../lib/firebase'
import { subscribeUserData } from '../../lib/firestore'

// ---------------------------------------------------------------------------
// App shell — wires the responsive layout (sidebar + mobile bottom nav),
// guards un-hydrated state with a skeleton, intercepts onboarding, and
// syncs data with Firestore when a user is authenticated.
// ---------------------------------------------------------------------------

/** Real-time cross-device sync with Firestore */
function useFirestoreSync(uid: string | null) {
  const applyRemoteData = useStore((s) => s.applyRemoteData)
  const saveToFirestore = useStore((s) => s.saveToFirestore)
  const hydrated = useStore((s) => s.hydrated)
  const [syncReady, setSyncReady] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isRemoteUpdateRef = useRef(false)
  const hasLoadedRemoteRef = useRef(false)

  // Subscribe to live Firestore user document for instant cross-device updates
  useEffect(() => {
    if (!uid || !hydrated) {
      setSyncReady(true)
      return
    }

    setSyncReady(false)
    hasLoadedRemoteRef.current = false

    const unsubscribe = subscribeUserData(
      uid,
      (remoteData) => {
        if (remoteData?.onboardingCompletedAt) {
          isRemoteUpdateRef.current = true
          applyRemoteData(remoteData)
          isRemoteUpdateRef.current = false
        }
        hasLoadedRemoteRef.current = true
        setSyncReady(true)
      },
      (err) => {
        console.error('[Fiscora] Firestore sync listener error:', err)
        hasLoadedRemoteRef.current = true
        setSyncReady(true)
      },
    )

    return () => {
      unsubscribe()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [uid, hydrated, applyRemoteData])

  // Debounced save for local store mutations, ignoring remote echo updates (fast 500ms sync)
  useEffect(() => {
    if (!uid) return
    const unsub = useStore.subscribe(() => {
      if (isRemoteUpdateRef.current || !hasLoadedRemoteRef.current) return

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        saveToFirestore(uid)
      }, 500)
    })
    return () => {
      unsub()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [uid, saveToFirestore])

  return { syncReady }
}

export function AppShell() {
  const hydrated = useStore((s) => s.hydrated)
  const onboardingCompletedAt = useStore((s) => s.onboardingCompletedAt)
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [moreOpen, setMoreOpen] = useState(false)

  // Real-time Firestore sync — returns syncReady state so Device 2 waits for cloud data
  const { syncReady } = useFirestoreSync(user?.uid ?? null)

  // Handle redirect result from signInWithRedirect (Google / Apple OAuth).
  // Must run once on mount — before any auth-gating renders.
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      // Non-fatal: log but don't crash. Common transient errors (popup-closed,
      // network hiccups) are silently swallowed; real errors surface in console.
      console.error('[Fiscora] getRedirectResult error:', err)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  const inOnboarding = location.pathname === '/onboarding'

  if (!hydrated || authLoading || (user && !syncReady)) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <DashboardSkeleton />
      </div>
    )
  }

  if (!user) {
    return <Login />
  }

  if (!onboardingCompletedAt && !inOnboarding) {
    return <Onboarding />
  }

  return (
    <>
      <Background />
      <div className="min-h-dvh">
        {/* Desktop sidebar */}
        <Sidebar />

        {/* Main column */}
        <div className="lg:pl-[288px]">
          <main className="mx-auto w-full max-w-5xl px-3.5 safe-main-top pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-8 lg:pb-16">
            <Outlet />
          </main>
        </div>

        {/* Mobile bottom dock + command hub */}
        <div className="lg:hidden">
          <BottomNav onOpenMore={() => setMoreOpen(true)} />
          <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
        </div>

        {/* Desktop floating quick-add (hidden on /burnout and /add where full-screen action controls are active, since sidebar already provides Add Transaction) */}
        {location.pathname !== '/burnout' && location.pathname !== '/add' && (
          <div className="no-print fixed bottom-8 right-8 z-40 hidden lg:block">
            <button
              type="button"
              onClick={() => navigate('/add')}
              className="btn-primary h-14 rounded-2xl px-5 text-base shadow-glow"
            >
              <span className="text-xl leading-none">+</span> Add Transaction
            </button>
          </div>
        )}

      </div>
    </>
  )
}
