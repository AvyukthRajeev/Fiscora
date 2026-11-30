import React, { useState, useRef } from 'react'
import { ArrowRight, ShieldCheck, Flame, Sparkles, Zap, CheckCircle2, RotateCcw, Check } from 'lucide-react'

interface HeroProps {
  onOpenRedirect: () => void
  onScrollToDemo: () => void
}

const HERO_CATEGORIES = [
  { id: 'drink', label: 'Drink', icon: '☕' },
  { id: 'snack', label: 'Snack', icon: '🍪' },
  { id: 'travel', label: 'Auto', icon: '🚕' },
  { id: 'food', label: 'Meal', icon: '🍕' },
]

export const Hero: React.FC<HeroProps> = ({ onOpenRedirect, onScrollToDemo }) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const [rotate, setRotate] = useState({ x: 0, y: 0 })
  const [selectedCat, setSelectedCat] = useState(HERO_CATEGORIES[0])
  const [amountStr, setAmountStr] = useState('40')
  const [loggedExpense, setLoggedExpense] = useState<{ label: string; icon: string; amount: number } | null>(null)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    const mult = 12
    setRotate({
      x: -(y / rect.height) * mult,
      y: (x / rect.width) * mult,
    })
  }

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 })
  }

  return (
    <section className="relative pt-24 pb-16 sm:pt-32 sm:pb-24 lg:pt-40 lg:pb-32 overflow-hidden bg-grid-pattern">
      {/* Background ambient orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-accent/10 rounded-full blur-[140px] pointer-events-none -z-10 animate-pulse-glow" />
      <div className="absolute top-1/3 right-10 w-[350px] h-[350px] bg-violet-600/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column: Psychological Copy & Action */}
          <div className="lg:col-span-7 text-center lg:text-left">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full badge-glow mb-5 text-xs font-mono tracking-wide">
              <span className="flex h-2 w-2 rounded-full bg-accent animate-ping" />
              <Sparkles className="w-3.5 h-3.5" />
              <span>THE ZERO-BS POCKET MONEY COMPANION</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-display font-black text-2xl xs:text-3xl sm:text-5xl lg:text-6xl tracking-tight text-white leading-[1.15] mb-4 sm:mb-5">
              Stop wondering{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-accent-soft to-white">
                where your money died
              </span>{' '}
              by the 18th.
            </h1>

            {/* Punchy Sub-copy */}
            <p className="text-sm sm:text-lg lg:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed mb-6 sm:mb-8">
              Traditional finance apps treat you like a 45-year-old mortgage broker.
              <strong className="text-white font-semibold"> Fiscora</strong> is built exclusively for students:
              daily safe-to-spend limits, live burnout date predictions, and habit scores designed to stop mid-month broke panics.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4 mb-8 sm:mb-10">
              <button
                onClick={onOpenRedirect}
                className="w-full sm:w-auto btn-accent px-6 py-3.5 sm:px-8 sm:py-4 rounded-xl sm:rounded-2xl text-sm sm:text-base font-display flex items-center justify-center gap-2.5 sm:gap-3 group cursor-pointer shadow-glow hover:shadow-glow-lg transition-all"
              >
                <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-ink-950" />
                <span>Launch Fiscora Web App</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onScrollToDemo}
                className="w-full sm:w-auto btn-glass px-5 py-3.5 sm:px-6 sm:py-4 rounded-xl sm:rounded-2xl text-sm sm:text-base font-display flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Try Workable Demo Below</span>
                <span className="w-2 h-2 rounded-full bg-accent" />
              </button>
            </div>

            {/* Psychological trust badges */}
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-6 border-t border-white/10 text-xs font-mono text-slate-400 text-left">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span>Zero Bank Passwords</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span>100% Offline-First Speed</span>
              </div>
              <div className="flex items-center gap-2 xs:col-span-2 sm:col-span-1">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                <span>No Ads, No Predatory Loans</span>
              </div>
            </div>
          </div>

          {/* Right Column: 3D Interactive Floating Liquid Glass Card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div
              ref={cardRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{
                transform: `perspective(1000px) rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
                transition: 'transform 0.15s ease-out',
              }}
              className="w-full max-w-sm sm:max-w-md glass-card p-5 sm:p-7 shadow-2xl relative select-none animate-float-slow"
            >
              {/* Top Card Header */}
              {/* Top Card Header: Exact Fiscora style */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-display font-bold text-sm">
                    S
                  </div>
                  <div>
                    <div className="font-display font-bold text-white text-sm leading-tight">
                      Hey, Alex
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      BITS Pilani · September
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-medium">
                  <Flame className="w-3.5 h-3.5 fill-emerald-400" /> {loggedExpense ? '9d Streak' : '8d Streak'}
                </div>
              </div>

              {/* Exact Fiscora Balance Hero Card */}
              <div className="mb-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Balance this month
                    </span>
                    <div className="font-display text-3xl font-black tracking-tight text-white mt-0.5">
                      ₹{(4240 - (loggedExpense ? loggedExpense.amount : 0)).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex flex-col items-center shrink-0 rounded-xl bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 text-center">
                    <span className="text-[9px] font-mono uppercase text-slate-400">HABIT</span>
                    <span className="font-display text-xl font-bold text-accent">88</span>
                    <span className="text-[9px] text-slate-300 font-medium">Rock-solid</span>
                  </div>
                </div>

                {/* 3-Col Stats */}
                <div className="grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-2.5 mt-3 text-left">
                  <div>
                    <div className="text-[9px] font-mono text-slate-400">Income</div>
                    <div className="font-display font-semibold text-xs text-emerald-400">+₹8,000</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-mono text-slate-400">Spent</div>
                    <div className="font-display font-semibold text-xs text-rose-400">
                      -₹{(3760 + (loggedExpense ? loggedExpense.amount : 0)).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-mono text-slate-400">Daily pace</div>
                    <div className="font-display font-semibold text-xs text-slate-300">₹200/d</div>
                  </div>
                </div>
              </div>

              {/* Safe To Spend Gauge */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 mb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center text-accent ring-1 ring-accent/30">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white">Safe to spend today</span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] font-mono">
                          out 28 Sep
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        ₹{Math.max(0, 340 - Math.round((loggedExpense ? loggedExpense.amount : 0) * 0.4))} left after today
                      </div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-accent text-base">
                    ₹{Math.max(0, 340 - Math.round((loggedExpense ? loggedExpense.amount : 0) * 0.4))}
                  </span>
                </div>
              </div>

              {/* Interactive Micro-demo Action */}
              <div className="pt-1">
                <div className="text-[10px] font-mono text-slate-400 mb-2 flex items-center justify-between">
                  <span>FAST EXPENSE LOG:</span>
                  <span className="text-accent">Enter actual cost</span>
                </div>

                {!loggedExpense ? (
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                    {/* Category Selector */}
                    <div className="grid grid-cols-4 gap-1">
                      {HERO_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCat(cat)}
                          className={`py-1 px-1.5 rounded-lg text-xs flex items-center justify-center gap-1 transition-all cursor-pointer ${
                            selectedCat.id === cat.id
                              ? 'bg-accent/20 border border-accent/60 text-white font-medium shadow-sm'
                              : 'bg-white/5 border border-white/5 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>{cat.icon}</span>
                          <span className="text-[10px]">{cat.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Amount Input with fast chips */}
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">₹</span>
                        <input
                          type="number"
                          value={amountStr}
                          onChange={(e) => setAmountStr(e.target.value)}
                          placeholder="Amount"
                          className="w-full bg-ink-950 border border-white/10 rounded-lg py-1.5 pl-6 pr-2 text-xs font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
                        />
                      </div>
                      {[20, 50, 100].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setAmountStr(String(chip))}
                          className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-[10px] font-mono text-slate-300 transition-colors cursor-pointer"
                        >
                          ₹{chip}
                        </button>
                      ))}
                    </div>

                    {/* Log Button */}
                    <button
                      type="button"
                      onClick={() => {
                        const amt = Math.max(1, parseInt(amountStr, 10) || 40)
                        setLoggedExpense({
                          label: selectedCat.label,
                          icon: selectedCat.icon,
                          amount: amt,
                        })
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-accent text-slate-950 font-bold text-xs hover:bg-accent-soft transition-all shadow-glow flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Log {selectedCat.icon} {selectedCat.label} (-₹{Math.max(1, parseInt(amountStr, 10) || 40)})</span>
                      <Zap className="w-3 h-3 fill-slate-950" />
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-accent/15 border border-accent/40 flex items-center justify-between animate-fade-in">
                    <div className="flex items-center gap-2 text-xs text-white">
                      <Check className="w-4 h-4 text-accent" />
                      <span>
                        Logged <strong>{loggedExpense.icon} {loggedExpense.label}</strong> (-₹{loggedExpense.amount})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLoggedExpense(null)
                        setAmountStr('40')
                      }}
                      className="flex items-center gap-1 text-[11px] font-mono text-accent hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
