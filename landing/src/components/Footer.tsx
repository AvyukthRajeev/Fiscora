import React from 'react'
import { Sparkles, Heart, Zap, ArrowUp, ShieldCheck } from 'lucide-react'

interface FooterProps {
  onOpenRedirect: () => void
  onScrollToDemo: () => void
}

export const Footer: React.FC<FooterProps> = ({ onOpenRedirect, onScrollToDemo }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="relative bg-ink-950 border-t border-white/10 pt-16 pb-12 overflow-hidden">
      {/* Background glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-accent/10 rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Bottom Giant CTA Banner */}
        <div className="glass-card p-6 sm:p-12 mb-12 sm:mb-16 text-center relative overflow-hidden border border-white/10 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-glow mb-4 text-[11px] sm:text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5" />
            <span>JOIN THE STUDENT MONEY REVOLUTION</span>
          </div>

          <h2 className="font-display font-black text-2xl sm:text-5xl text-white tracking-tight mb-4 max-w-2xl mx-auto">
            Ready to end your mid-month broke panic forever?
          </h2>

          <p className="text-slate-300 text-xs sm:text-base max-w-xl mx-auto mb-6 sm:mb-8 font-normal">
            Zero setup fees. Zero bank logins. Instant offline-first tracking. Take back control of your pocket money in 10 seconds.
          </p>

          <button
            onClick={onOpenRedirect}
            className="btn-accent w-full sm:w-auto justify-center px-6 py-3.5 sm:px-8 sm:py-4 rounded-2xl text-sm sm:text-base font-display inline-flex items-center gap-2.5 cursor-pointer shadow-glow hover:shadow-glow-lg transition-all"
          >
            <Zap className="w-5 h-5 fill-ink-950" />
            <span>Launch Fiscora Web App Now</span>
          </button>
        </div>

        {/* Footer Navigation Columns */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-white/10">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-ink-900 border border-white/10 flex items-center justify-center">
                <img src="/fiscora-mark.svg" alt="Fiscora" className="w-5 h-5" />
              </div>
              <span className="font-display font-black text-xl text-white tracking-tight">
                FISCORA
              </span>
            </div>
            <p className="text-slate-400 text-xs sm:text-sm max-w-sm leading-relaxed">
              The student-first treasury companion. Designed to help hostelites, college scholars, and interns conquer pocket money anxiety with psychology-driven daily limits.
            </p>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Offline-First · Zero Invasive Bank Data</span>
            </div>
          </div>

          <div>
            <h4 className="font-mono text-xs font-bold uppercase text-white tracking-wider mb-4">
              INTERACTIVE DEMOS
            </h4>
            <ul className="space-y-2 text-xs font-mono text-slate-400">
              <li>
                <a
                  href="#workable-demo"
                  onClick={onScrollToDemo}
                  className="hover:text-accent transition-colors"
                >
                  Workable App Simulator
                </a>
              </li>
              <li>
                <a href="#workable-demo" className="hover:text-accent transition-colors">
                  Reality Check Burnout Date
                </a>
              </li>
              <li>
                <a href="#workable-demo" className="hover:text-accent transition-colors">
                  Money Archetype Scanner
                </a>
              </li>
              <li>
                <a href="#workable-demo" className="hover:text-accent transition-colors">
                  Savings Pot Vault
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs font-bold uppercase text-white tracking-wider mb-4">
              DIRECT LAUNCH
            </h4>
            <ul className="space-y-2 text-xs font-mono text-slate-400">
              <li>
                <button
                  onClick={onOpenRedirect}
                  className="hover:text-accent transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <Zap className="w-3 h-3 text-accent" />
                  <span>Launch Web App</span>
                </button>
              </li>
              <li>
                <button
                  onClick={scrollToTop}
                  className="hover:text-accent transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <ArrowUp className="w-3 h-3 text-accent" />
                  <span>Back to top</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-1">
            <span>Crafted with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for students worldwide.</span>
          </div>
          <div>© {new Date().getFullYear()} Fiscora. All rights reserved.</div>
        </div>
      </div>
    </footer>
  )
}
