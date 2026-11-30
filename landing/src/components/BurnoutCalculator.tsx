import React, { useState } from 'react'
import { CheckCircle2, Flame, ArrowRight, ShieldAlert } from 'lucide-react'
import { playClickSound, playWarningSound } from '../utils/audio'

interface BurnoutCalculatorProps {
  onOpenRedirect: () => void
}

export const BurnoutCalculator: React.FC<BurnoutCalculatorProps> = ({ onOpenRedirect }) => {
  const [allowance, setAllowance] = useState(6000)
  const [dailySpend, setDailySpend] = useState(280)
  const [fixedExpenses, setFixedExpenses] = useState(1200) // Metro pass, books, hostel dues

  // Calculations
  const discretionaryPool = Math.max(0, allowance - fixedExpenses)
  const daysMoneyWillLast = dailySpend > 0 ? Math.floor(discretionaryPool / dailySpend) : 31
  const burnoutDay = Math.min(31, Math.max(1, daysMoneyWillLast))
  const isBrokeEarly = burnoutDay < 27
  const safeDailyTarget = Math.round(discretionaryPool / 30)

  const handleSliderChange = (setter: (val: number) => void, val: number) => {
    setter(val)
    if (dailySpend > 350 && isBrokeEarly) {
      playWarningSound()
    } else {
      playClickSound()
    }
  }

  return (
    <section className="py-16 sm:py-24 relative bg-ink-900/40 border-y border-white/5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Interactive Sliders */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-glow text-xs font-mono">
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span>THE REALITY CHECK SIMULATOR</span>
            </div>

            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight leading-tight">
              When will you run out of money?{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-amber-400">
                Let’s calculate your burnout date.
              </span>
            </h2>

            <p className="text-slate-300 text-xs sm:text-base leading-relaxed">
              Slide your real numbers below. Most students overestimate how long ₹5,000 lasts.
              Fiscora calculates your survival threshold in milliseconds.
            </p>

            {/* Slider 1: Monthly Pocket Money */}
            <div className="p-4 sm:p-5 rounded-2xl bg-ink-950/80 border border-white/10">
              <div className="flex justify-between items-center mb-2 sm:mb-3">
                <label className="text-[11px] sm:text-xs font-mono text-slate-300">
                  1. MONTHLY POCKET MONEY / STIPEND
                </label>
                <span className="font-mono font-bold text-accent text-base sm:text-lg">
                  ₹{allowance.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={2000}
                max={20000}
                step={500}
                value={allowance}
                onChange={(e) => handleSliderChange(setAllowance, Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer h-2 bg-ink-800 rounded-lg"
              />
            </div>

            {/* Slider 2: Daily Canteen / Impulse Spends */}
            <div className="p-4 sm:p-5 rounded-2xl bg-ink-950/80 border border-white/10">
              <div className="flex justify-between items-center mb-2 sm:mb-3">
                <label className="text-[11px] sm:text-xs font-mono text-slate-300">
                  2. DAILY CANTEEN & IMPULSE SPENDS
                </label>
                <span className="font-mono font-bold text-rose-400 text-base sm:text-lg">
                  ₹{dailySpend}/day
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={1000}
                step={20}
                value={dailySpend}
                onChange={(e) => handleSliderChange(setDailySpend, Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer h-2 bg-ink-800 rounded-lg"
              />
            </div>

            {/* Slider 3: Fixed Monthly Commits */}
            <div className="p-4 sm:p-5 rounded-2xl bg-ink-950/80 border border-white/10">
              <div className="flex justify-between items-center mb-2 sm:mb-3">
                <label className="text-[11px] sm:text-xs font-mono text-slate-300">
                  3. FIXED COMMITS (METRO / RENT / DUES)
                </label>
                <span className="font-mono font-bold text-slate-200 text-base sm:text-lg">
                  ₹{fixedExpenses}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5000}
                step={200}
                value={fixedExpenses}
                onChange={(e) => handleSliderChange(setFixedExpenses, Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer h-2 bg-ink-800 rounded-lg"
              />
            </div>
          </div>

          {/* Right Column: Dynamic Diagnosis & Burnout Outcome */}
          <div className="lg:col-span-6">
            <div className="glass-card p-4 sm:p-8 border border-white/10 relative shadow-2xl">
              {/* Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 sm:pb-6 border-b border-white/10 mb-4 sm:mb-6">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${
                      isBrokeEarly ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'
                    }`}
                  />
                  <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-slate-400">
                    DIAGNOSTIC VERDICT
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-mono font-bold ${
                    isBrokeEarly
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {isBrokeEarly ? 'CRITICAL BURNOUT RISK' : 'HEALTHY TREASURY'}
                </span>
              </div>

              {/* Big Day Burnout Countdown */}
              <div className="text-center py-4 mb-4 sm:mb-6 bg-ink-950/70 rounded-2xl border border-white/5">
                <div className="text-[10px] sm:text-xs font-mono text-slate-400 mb-1 sm:mb-2">
                  PROJECTED FUNDS EXHAUSTION
                </div>
                <div
                  className={`font-display font-black text-4xl sm:text-6xl tracking-tight mb-1 sm:mb-2 ${
                    isBrokeEarly ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  Day {burnoutDay}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 max-w-sm mx-auto px-4 font-mono">
                  {isBrokeEarly
                    ? `💀 At this rate, your money runs dry ${31 - burnoutDay} days before the month ends. You will survive on dry hostel noodles!`
                    : `🏆 Congratulations! Your money comfortably powers you all the way through the 30th!`}
                </p>
              </div>

              {/* Fiscora Prescription */}
              <div className="space-y-3 mb-8">
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <span className="text-white font-semibold">Fiscora Safe Target: </span>
                    <span className="text-slate-300">
                      To safely reach Day 30 without asking parents for extra cash, cap daily discretionary spends at{' '}
                    </span>
                    <strong className="text-accent font-mono">₹{safeDailyTarget}/day</strong>.
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <span className="text-white font-semibold">The Invisible Leak: </span>
                    <span className="text-slate-300">
                      Your daily ₹{dailySpend} impulse habit accumulates to{' '}
                    </span>
                    <strong className="text-rose-400 font-mono">₹{(dailySpend * 30).toLocaleString()}</strong>{' '}
                    <span className="text-slate-300">every month.</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => {
                  playClickSound()
                  onOpenRedirect()
                }}
                className="w-full btn-accent py-4 rounded-2xl text-sm font-display flex items-center justify-center gap-2 cursor-pointer group shadow-glow"
              >
                <span>Automate Safe Limits in Fiscora App</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
