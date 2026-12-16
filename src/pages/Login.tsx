import { useEffect, useState } from 'react'
import {
  GoogleAuthProvider,
  OAuthProvider,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { auth } from '../lib/firebase'
import { ArrowLeft, Mail } from 'lucide-react'
import { LogoMark } from '../components/ui/Logo'

// ---------------------------------------------------------------------------
// Login / Sign-up / Forgot-password — Google, Apple, email/password.
// Full-screen 3D background with login form overlaid on top.
// ---------------------------------------------------------------------------

type View = 'login' | 'forgot'

/** Convert a raw Firebase error message / code into something human-friendly. */
function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  console.error('[Fiscora Auth Error]:', e)
  if (msg.includes('auth/unauthorized-domain'))
    return 'Domain unauthorized: "fiscora-students.web.app" must be added to Firebase Console > Authentication > Settings > Authorized domains.'
  if (msg.includes('auth/user-not-found') || msg.includes('auth/wrong-password') || msg.includes('auth/invalid-credential'))
    return 'Incorrect email or password — please try again.'
  if (msg.includes('auth/email-already-in-use'))
    return 'An account with this email already exists. Try signing in instead.'
  if (msg.includes('auth/weak-password'))
    return 'Password is too weak — use at least 6 characters.'
  if (msg.includes('auth/invalid-email'))
    return "That doesn't look like a valid email address."
  if (msg.includes('auth/too-many-requests'))
    return 'Too many failed attempts. Wait a moment and try again.'
  if (msg.includes('auth/network-request-failed'))
    return 'Network error — check your connection and try again.'
  if (msg.includes('auth/popup-closed-by-user') || msg.includes('auth/cancelled-popup-request'))
    return 'Sign-in was cancelled or the window closed. Please try again.'
  if (msg.includes('auth/popup-blocked'))
    return 'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.'
  return e instanceof Error ? e.message : 'Sign in failed. Please try again.'
}

export function Login() {
  const [view, setView] = useState<View>('login')
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockUntil, setLockUntil] = useState(0)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const lockSecondsLeft = Math.max(0, Math.ceil((lockUntil - nowMs) / 1000))

  useEffect(() => {
    if (lockUntil <= Date.now()) return
    const timer = setInterval(() => setNowMs(Date.now()), 500)
    return () => clearInterval(timer)
  }, [lockUntil])

  // ---- Social providers ----

  const signInWithProvider = async (provider: GoogleAuthProvider | OAuthProvider) => {
    setError('')
    setLoading(true)
    try {
      // Use redirect instead of popup — avoids cross-origin storage issues
      // on *.web.app domains in modern Chrome. getRedirectResult() in
      // AppShell handles the result when the user returns.
      await signInWithRedirect(auth, provider)
    } catch (e: unknown) {
      const msg = friendlyError(e)
      if (msg) setError(msg)
      setLoading(false)
    }
    // Note: setLoading(false) NOT called on success — the page will redirect
  }

  const handleGoogle = () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    return signInWithProvider(provider)
  }
  const handleApple = () => signInWithProvider(new OAuthProvider('apple.com'))

  // ---- Email / password ----

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (lockSecondsLeft > 0) {
      setError(`Too many failed attempts. Please wait ${lockSecondsLeft}s before trying again.`)
      return
    }
    if (isSignUp && password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    setError('')
    setLoading(true)
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email.trim(), password)
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      }
      setFailedAttempts(0)
      setLockUntil(0)
    } catch (e: unknown) {
      const nextFails = failedAttempts + 1
      setFailedAttempts(nextFails)
      if (nextFails >= 3) {
        const cooldownMs = Math.min(30_000, 2 ** (nextFails - 2) * 1000)
        setNowMs(Date.now())
        setLockUntil(Date.now() + cooldownMs)
      }
      setError(friendlyError(e))
    } finally {
      setLoading(false)
    }
  }

  // ---- Forgot password ----

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await sendPasswordResetEmail(auth, email)
      setInfo('Check your email for a password reset link.')
    } catch (e: unknown) {
      setError(friendlyError(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Full-screen 3D background */}
      <iframe
        src="https://my.spline.design/reactiveorb-6AXCwS7t968JvycKBLXygE3D/"
        title="Fiscora 3D background"
        className="spline-bg"
        frameBorder="0"
        sandbox="allow-scripts allow-same-origin"
        referrerPolicy="no-referrer"
        allow="autoplay"
      />

      {/* Login form overlay — pointer-events pass through to orb elsewhere */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 sm:px-6 lg:justify-start lg:pl-[12%]">
        <div className="pointer-events-auto w-full max-w-sm">
          {view === 'forgot' ? (
            /* ---- Forgot password view ---- */
            <>
              <div className="mb-8 flex flex-col items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 ring-1 ring-accent/30 backdrop-blur-sm">
                  <Mail size={24} className="text-accent" />
                </div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100">Reset password</h1>
                <p className="text-center text-sm text-slate-500">
                  Enter your email and we'll send you a secure reset link.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] p-6 shadow-card backdrop-blur-xl bg-black/40">
                <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
                  <div>
                    <span className="label">Email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input"
                      required
                      autoFocus
                    />
                  </div>

                  {error && <p className="text-sm text-rose-400">{error}</p>}
                  {info && <p className="text-sm text-emerald-400">{info}</p>}

                  <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
                    {loading ? 'Sending...' : 'Send reset link'}
                  </button>
                </form>
              </div>

              <button
                type="button"
                onClick={() => { setView('login'); setError(''); setInfo('') }}
                className="mt-5 flex items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-slate-300"
              >
                <ArrowLeft size={14} /> Back to sign in
              </button>
            </>
          ) : (
            /* ---- Main login / sign-up view ---- */
            <>
              {/* Logo */}
              <div className="mb-8 flex flex-col items-center gap-3">
                <LogoMark size="xl" />
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-100">
                  {isSignUp ? 'Create account' : 'Welcome back'}
                </h1>
                <p className="text-center text-sm text-slate-500">
                  {isSignUp
                    ? 'Start tracking your money habits'
                    : 'Sign in to access your finances'}
                </p>
              </div>

              {/* Card */}
              <div className="rounded-2xl border border-white/[0.08] p-6 shadow-card backdrop-blur-xl bg-black/40">
                {/* Google sign-in */}
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={loading}
                  className="btn-ghost w-full py-3 text-base"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Continue with Google
                </button>

                {/* Apple sign-in */}
                <button
                  type="button"
                  onClick={handleApple}
                  disabled={loading}
                  className="btn-ghost mt-3 w-full py-3 text-base"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                  Continue with Apple
                </button>

                {error && (
                  <p className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-center text-xs font-medium text-rose-400">
                    {error}
                  </p>
                )}

                {/* Divider */}
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/[0.08]" />
                  <span className="text-2xs font-medium uppercase tracking-widest text-slate-600">or</span>
                  <div className="h-px flex-1 bg-white/[0.08]" />
                </div>

                {/* Email form */}
                <form onSubmit={handleEmail} className="flex flex-col gap-4">
                  <div>
                    <span className="label">Email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input"
                      required
                    />
                  </div>
                  <div>
                    <span className="label">Password</span>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="input"
                      required
                      minLength={6}
                    />
                  </div>

                  {/* Forgot password link */}
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => { setView('forgot'); setError(''); setInfo('') }}
                      className="self-end text-2xs font-semibold text-slate-500 hover:text-slate-300"
                    >
                      Forgot password?
                    </button>
                  )}

                  {error && (
                    <p className="text-sm text-rose-400">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full py-3 text-base"
                  >
                    {loading ? 'Please wait...' : isSignUp ? 'Create account' : 'Sign in'}
                  </button>
                </form>
              </div>

              {/* Toggle sign-in / sign-up */}
              <p className="mt-5 text-center text-sm text-slate-500">
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(!isSignUp); setError(''); setInfo('') }}
                  className="font-semibold text-accent hover:brightness-125"
                >
                  {isSignUp ? 'Sign in' : 'Sign up'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
