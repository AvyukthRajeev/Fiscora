import React, { useState, useEffect } from 'react'
import { Sparkles, Music, ExternalLink, Zap } from 'lucide-react'
import { toggleCalmMusic, isCalmMusicPlaying, startCalmMusic } from '../utils/music'

interface NavbarProps {
  currentAccent: string
  onAccentChange: (accent: string) => void
  onOpenRedirect: () => void
}

const ACCENTS = [
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
  { id: 'mint', label: 'Mint', color: '#2dd4bf' },
  { id: 'sky', label: 'Sky', color: '#38bdf8' },
  { id: 'violet', label: 'Violet', color: '#8b5cf6' },
  { id: 'rose', label: 'Rose', color: '#f472b6' },
  { id: 'amber', label: 'Amber', color: '#f59e0b' },
]

export const Navbar: React.FC<NavbarProps> = ({
  currentAccent,
  onAccentChange,
  onOpenRedirect,
}) => {
  const [musicPlaying, setMusicPlaying] = useState(() => isCalmMusicPlaying())
  const [scrolled, setScrolled] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    if (isCalmMusicPlaying()) {
      startCalmMusic()
      setMusicPlaying(true)
    }

    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight
      if (totalScroll > 0) {
        setScrollProgress((window.scrollY / totalScroll) * 100)
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleMusicToggle = () => {
    const newState = toggleCalmMusic()
    setMusicPlaying(newState)
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-ink-950/90 backdrop-blur-xl border-b border-white/10 py-2.5 sm:py-3 shadow-2xl'
          : 'bg-ink-950/70 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none py-3 sm:py-5 border-b border-white/5 sm:border-none'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
        {/* Logo & Name */}
        <div
          className="flex items-center gap-2 sm:gap-3 group cursor-pointer shrink-0"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-ink-900 border border-white/10 flex items-center justify-center overflow-hidden shadow-lg group-hover:border-accent/50 transition-colors">
            <div className="absolute inset-0 bg-accent/15 blur-sm" />
            <img src="/fiscora-mark.svg" alt="Fiscora" className="w-5 h-5 sm:w-6 sm:h-6 relative z-10" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-white">
              FISCORA
            </span>
            <span className="hidden xs:inline-block px-1.5 py-0.5 text-[9px] sm:text-[10px] font-mono uppercase rounded bg-accent/20 text-accent font-semibold">
              OS
            </span>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Live Theme Accent Switcher (Desktop only) */}
          <div className="hidden md:flex items-center gap-1.5 p-1 bg-ink-900/90 border border-white/10 rounded-full backdrop-blur-md">
            <span className="text-[11px] font-mono text-slate-400 pl-2 pr-1 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-accent" /> THEME
            </span>
            {ACCENTS.map((acc) => (
              <button
                key={acc.id}
                onClick={() => onAccentChange(acc.id)}
                title={`Switch to ${acc.label}`}
                className={`w-5 h-5 rounded-full transition-all duration-200 ${
                  currentAccent === acc.id
                    ? 'ring-2 ring-white scale-110 shadow-lg'
                    : 'opacity-40 hover:opacity-100 hover:scale-105'
                }`}
                style={{ backgroundColor: acc.color }}
              />
            ))}
          </div>

          {/* Calm Ambient Music Toggle */}
          <button
            onClick={handleMusicToggle}
            className={`px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border transition-all text-xs flex items-center gap-1.5 sm:gap-2 cursor-pointer shrink-0 ${
              musicPlaying
                ? 'bg-accent/20 border-accent/40 text-accent shadow-sm'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-400 hover:text-white'
            }`}
            title={musicPlaying ? 'Mute calm ambient music' : 'Play peaceful background ambient music'}
          >
            <Music className={`w-3.5 h-3.5 ${musicPlaying ? 'animate-pulse text-accent' : 'text-slate-400'}`} />
            <span className="text-[11px] sm:text-xs font-mono font-medium">
              {musicPlaying ? 'Music: ON' : 'OFF'}
            </span>
            {musicPlaying && (
              <span className="flex items-center gap-0.5 h-2">
                <span className="w-0.5 h-2 bg-accent rounded-full animate-pulse" />
                <span className="w-0.5 h-3 bg-accent rounded-full animate-pulse delay-75" />
                <span className="w-0.5 h-1.5 bg-accent rounded-full animate-pulse delay-150" />
              </span>
            )}
          </button>

          {/* Launch App CTA Button */}
          <button
            onClick={onOpenRedirect}
            className="btn-accent px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-display flex items-center gap-1.5 sm:gap-2 group cursor-pointer shrink-0 shadow-sm"
          >
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-ink-950 group-hover:rotate-12 transition-transform" />
            <span className="font-semibold">Launch App</span>
            <ExternalLink className="hidden sm:inline w-3.5 h-3.5 opacity-70" />
          </button>
        </div>
      </div>

      {/* Laser Scroll Progress Bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/[0.04] overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-accent via-accent-soft to-white shadow-[0_0_12px_rgb(var(--accent))]"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </header>
  )
}
