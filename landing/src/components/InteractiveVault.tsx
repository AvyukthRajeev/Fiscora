import React, { useState } from 'react'
import { Coins, Sparkles, Trophy, Headphones, RotateCcw, ArrowRight, CheckCircle2 } from 'lucide-react'
import confetti from 'canvas-confetti'
import { playSuccessChime, playClickSound } from '../utils/audio'

interface InteractiveVaultProps {
  onOpenRedirect: () => void
}

export const InteractiveVault: React.FC<InteractiveVaultProps> = ({ onOpenRedirect }) => {
  const target = 4500
  const [saved, setSaved] = useState(2800)
  const progress = Math.min(100, Math.round((saved / target) * 100))
  const isComplete = saved >= target

  const handleDeposit = (amount: number) => {
    playSuccessChime()
    const nextSaved = Math.min(target, saved + amount)
    setSaved(nextSaved)

    if (nextSaved >= target && !isComplete) {
      confetti({
        particleCount: 60,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#10b981', '#f59e0b', '#38bdf8'],
      })
    }
  }

  const handleReset = () => {
    playClickSound()
    setSaved(2800)
  }

  return (
    <section className="py-24 relative bg-ink-950/80 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Info */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-glow text-xs font-mono">
              <Coins className="w-3.5 h-3.5 text-accent" />
              <span>SAVINGS POTS & DREAM VAULTS</span>
            </div>

            <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight leading-tight">
              Save without feeling like you’re sacrificing your life.
            </h2>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              Don’t let your money sit in one giant tempting pool. Fiscora lets you cordon off funds into dedicated visual pots for tech gear, travel trips, or emergency buffers.
            </p>

            <div className="space-y-3 pt-2 text-left max-w-lg mx-auto lg:mx-0 text-xs sm:text-sm text-slate-300">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span>Micro-stashing: Save ₹50 or ₹100 from leftover daily budget</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span>Visual goal progression keeps you motivated</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span>No lock-ins: Your money stays 100% in your own hands</span>
              </div>
            </div>
          </div>

          {/* Right Workable Interactive Vault Card */}
          <div className="lg:col-span-6">
            <div className="glass-card p-6 sm:p-8 border border-white/10 shadow-2xl relative">
              {/* Vault Header */}
              <div className="flex items-center justify-between pb-5 border-b border-white/10 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-400 shadow-lg">
                    <Headphones className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono text-violet-400 uppercase font-semibold">
                      ACTIVE SAVINGS POT
                    </span>
                    <h3 className="font-display font-bold text-white text-lg">
                      Noise-Cancelling Headphones
                    </h3>
                  </div>
                </div>

                <button
                  onClick={handleReset}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all text-xs flex items-center gap-1 cursor-pointer"
                  title="Reset vault"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="font-mono text-[11px]">Reset</span>
                </button>
              </div>

              {/* Progress readout */}
              <div className="mb-6">
                <div className="flex justify-between items-baseline mb-2">
                  <span className="text-3xl sm:text-4xl font-display font-black text-white">
                    ₹{saved.toLocaleString()}
                  </span>
                  <span className="font-mono text-sm text-slate-400">
                    Goal: ₹{target.toLocaleString()} ({progress}%)
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-4 rounded-full bg-ink-900 overflow-hidden p-0.5 border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-accent via-emerald-400 to-sky-400 rounded-full transition-all duration-500 shadow-glow"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Goal Achieved Toast */}
              {isComplete ? (
                <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold flex items-center justify-between mb-6 animate-scale-in">
                  <span className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-emerald-400" />
                    GOAL CONQUERED! SOUNDTRACK YOUR LIFE!
                  </span>
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                </div>
              ) : null}

              {/* Interactive Deposit buttons */}
              <div className="space-y-3 mb-8">
                <div className="text-xs font-mono text-slate-400 flex items-center justify-between">
                  <span>TEST DEPOSITING LEFTOVER POCKET CASH:</span>
                  <span className="text-accent text-[11px]">Tap to stash!</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    disabled={isComplete}
                    onClick={() => handleDeposit(100)}
                    className="p-3 rounded-xl bg-white/[0.04] hover:bg-accent/20 border border-white/10 hover:border-accent text-center transition-all cursor-pointer disabled:opacity-40"
                  >
                    <div className="font-mono font-bold text-accent text-sm">+₹100</div>
                    <div className="text-[10px] text-slate-400 font-mono">Chai Leftover</div>
                  </button>
                  <button
                    disabled={isComplete}
                    onClick={() => handleDeposit(250)}
                    className="p-3 rounded-xl bg-white/[0.04] hover:bg-accent/20 border border-white/10 hover:border-accent text-center transition-all cursor-pointer disabled:opacity-40"
                  >
                    <div className="font-mono font-bold text-accent text-sm">+₹250</div>
                    <div className="text-[10px] text-slate-400 font-mono">Cooked at home</div>
                  </button>
                  <button
                    disabled={isComplete}
                    onClick={() => handleDeposit(500)}
                    className="p-3 rounded-xl bg-white/[0.04] hover:bg-accent/20 border border-white/10 hover:border-accent text-center transition-all cursor-pointer disabled:opacity-40"
                  >
                    <div className="font-mono font-bold text-accent text-sm">+₹500</div>
                    <div className="text-[10px] text-slate-400 font-mono">Stipend Bonus</div>
                  </button>
                </div>
              </div>

              {/* CTA */}
              <button
                onClick={() => {
                  playClickSound()
                  onOpenRedirect()
                }}
                className="w-full btn-accent py-3.5 rounded-2xl text-xs sm:text-sm font-display flex items-center justify-center gap-2 cursor-pointer shadow-glow"
              >
                <span>Create Your Own Pots in Fiscora</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
