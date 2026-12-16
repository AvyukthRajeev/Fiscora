import { useState, useEffect } from 'react'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { InteractiveAppShowcase } from './components/InteractiveAppShowcase'
import { BurnoutCalculator } from './components/BurnoutCalculator'
import { StudentMoneyLessons } from './components/StudentMoneyLessons'
import { ComparisonSection } from './components/ComparisonSection'
import { Footer } from './components/Footer'
import { ScrollReveal } from './components/ScrollReveal'
import { playWarpSound } from './utils/audio'

const DEFAULT_APP_URL = 'https://fiscora-students.web.app'
const ALLOWED_APP_ORIGINS = new Set([
  'https://fiscora-students.web.app',
  'https://fiscora-b40f8.web.app',
])

function resolveSafeTargetUrl(candidate: string | null): string | null {
  if (!candidate) return null
  try {
    const parsed = new URL(candidate)
    if (ALLOWED_APP_ORIGINS.has(parsed.origin)) {
      return parsed.toString()
    }
    const isLocalHost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    if (
      isLocalHost &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString()
    }
  } catch {
    // Reject malformed URLs, javascript:, data:, etc.
  }
  return null
}

export function App() {
  const [accent, setAccent] = useState<string>(() => {
    return localStorage.getItem('fiscora_accent') || 'emerald'
  })

  const [targetUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const toParam = resolveSafeTargetUrl(params.get('to') || params.get('app'))
      if (toParam) return toParam
      const saved = resolveSafeTargetUrl(localStorage.getItem('fiscora_target_url'))
      if (saved) return saved
      localStorage.removeItem('fiscora_target_url')
    }
    // Live Fiscora Web App production URL
    return DEFAULT_APP_URL
  })

  const [isWarping, setIsWarping] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent)
    localStorage.setItem('fiscora_accent', accent)
  }, [accent])

  const handleLaunchApp = () => {
    playWarpSound()
    setIsWarping(true)

    // Smooth cinematic warp transition directly into the application
    setTimeout(() => {
      window.location.href = targetUrl
    }, 700)
  }

  const scrollToDemo = () => {
    const el = document.getElementById('workable-demo')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-ink-950 text-slate-100 flex flex-col selection:bg-accent/30 selection:text-white relative">
      {/* Fullscreen Cinematic Warp Portal (Triggered when entering app) */}
      {isWarping && (
        <div className="fixed inset-0 z-[100] bg-ink-950 flex items-center justify-center overflow-hidden animate-fade-in">
          {/* Radial hyper-ring */}
          <div className="absolute w-[180vw] h-[180vh] rounded-full bg-gradient-to-r from-accent/30 via-accent-soft/20 to-transparent blur-3xl animate-ping" />
          <div className="relative z-10 flex flex-col items-center gap-4 text-center px-4 animate-scale-in">
            <div className="w-20 h-20 rounded-3xl bg-ink-900 border border-accent/50 flex items-center justify-center shadow-[0_0_80px_rgb(var(--accent)/0.6)]">
              <img src="/fiscora-mark.svg" alt="Fiscora" className="w-12 h-12 animate-pulse" />
            </div>
            <div className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight">
              Entering Fiscora...
            </div>
            <div className="text-xs sm:text-sm font-mono text-accent tracking-widest uppercase">
              Initializing Student OS
            </div>
          </div>
        </div>
      )}

      {/* Top sticky navbar with theme switcher & laser progress */}
      <Navbar
        currentAccent={accent}
        onAccentChange={setAccent}
        onOpenRedirect={handleLaunchApp}
      />

      {/* Main Content with Scroll Reveals */}
      <main className="flex-1 overflow-hidden">
        <Hero
          onOpenRedirect={handleLaunchApp}
          onScrollToDemo={scrollToDemo}
        />

        {/* 1:1 Authentic Desktop Studio Window */}
        <ScrollReveal direction="up">
          <InteractiveAppShowcase onOpenRedirect={handleLaunchApp} />
        </ScrollReveal>

        {/* Reality Check Burnout Date & Safe-To-Spend Calculator */}
        <ScrollReveal direction="up" delay={40}>
          <BurnoutCalculator onOpenRedirect={handleLaunchApp} />
        </ScrollReveal>

        {/* Real Student Financial Facts & Behavioral Lessons */}
        <StudentMoneyLessons onOpenRedirect={handleLaunchApp} />

        {/* Psychological Comparison: Blind Panic vs Godmode */}
        <ScrollReveal direction="up" delay={40}>
          <ComparisonSection onOpenRedirect={handleLaunchApp} />
        </ScrollReveal>
      </main>

      {/* Footer */}
      <Footer
        onOpenRedirect={handleLaunchApp}
        onScrollToDemo={scrollToDemo}
      />
    </div>
  )
}

export default App
