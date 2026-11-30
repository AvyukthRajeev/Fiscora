import React, { useState } from 'react'
import {
  ArrowRight,
  Zap,
  Coffee,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Users,
  Send,
  MessageSquare,
  ChevronDown,
} from 'lucide-react'

interface StudentMoneyLessonsProps {
  onOpenRedirect: () => void
}

interface SplitItem {
  id: string
  title: string
  icon: string
  totalBill: number
  friendsOwe: number
  friendsCount: number
  friendNames: string
  defaultSelected: boolean
}

export const StudentMoneyLessons: React.FC<StudentMoneyLessonsProps> = ({ onOpenRedirect }) => {

  // =========================================================================
  // EXPERIMENT 01: UPI Frictionless Scan Simulator
  // =========================================================================
  const [upiScans, setUpiScans] = useState(2)
  const dailySpendPerScan = 80
  const monthlyLeak = upiScans * dailySpendPerScan * 30
  const yearlyLeak = monthlyLeak * 12

  // =========================================================================
  // EXPERIMENT 02: Interactive Runway Curve & Day 21 Crash Simulator
  // =========================================================================
  const [runwayMode, setRunwayMode] = useState<'both' | 'blind' | 'fiscora'>('both')
  const [scrubDay, setScrubDay] = useState<number | null>(null)

  const getBlindVal = (day: number) => {
    if (day <= 21) {
      return Math.max(0, Math.round(8000 - 8000 * Math.pow(day / 21, 1.25)))
    }
    return 0
  }

  const getFiscoraVal = (day: number) => {
    return Math.round(8000 - (day - 1) * 227)
  }

  const getGraphX = (day: number) => 55 + ((day - 1) / 29) * 500
  const getGraphY = (val: number) => 255 - (Math.max(0, Math.min(8000, val)) / 8000) * 220

  const handleGraphScrub = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const relativeX = Math.max(0, Math.min(rect.width, clientX - rect.left))
    const pct = relativeX / rect.width
    const day = Math.min(30, Math.max(1, Math.round(1 + pct * 29)))
    setScrubDay(day)
  }

  // =========================================================================
  // EXPERIMENT 03: The Social Split & Ghost Debt Black Hole (NEW TOPIC!)
  // =========================================================================
  const SPLIT_SCENARIOS: SplitItem[] = [
    {
      id: 'auto',
      title: 'Shared Auto / Rapido',
      icon: '🚕',
      totalBill: 180,
      friendsOwe: 135,
      friendsCount: 3,
      friendNames: 'Rohan, Ananya, Kabir',
      defaultSelected: true,
    },
    {
      id: 'pizza',
      title: 'Late Night Hostel Pizza',
      icon: '🍕',
      totalBill: 960,
      friendsOwe: 720,
      friendsCount: 3,
      friendNames: 'Sahil, Tanya, Dev',
      defaultSelected: true,
    },
    {
      id: 'groceries',
      title: 'Flat Maggi, Milk & Snacks',
      icon: '🛒',
      totalBill: 840,
      friendsOwe: 560,
      friendsCount: 2,
      friendNames: 'Roommate 1 & 2',
      defaultSelected: false,
    },
    {
      id: 'canteen',
      title: 'Canteen Chai & Samosa Round',
      icon: '☕',
      totalBill: 220,
      friendsOwe: 165,
      friendsCount: 3,
      friendNames: 'College friends group',
      defaultSelected: true,
    },
  ]

  const [activeSplits, setActiveSplits] = useState<string[]>(['auto', 'pizza', 'canteen'])
  const [nudgeSentToast, setNudgeSentToast] = useState<string | null>(null)
  const [recoveredAmount, setRecoveredAmount] = useState<number>(0)

  const toggleSplit = (id: string) => {
    setActiveSplits((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const selectedSplitItems = SPLIT_SCENARIOS.filter((item) => activeSplits.includes(item.id))
  const totalPaidUpfront = selectedSplitItems.reduce((acc, curr) => acc + curr.totalBill, 0)
  const totalGhostDebt = selectedSplitItems.reduce((acc, curr) => acc + curr.friendsOwe, 0)
  const myActualShare = totalPaidUpfront - totalGhostDebt

  const startingPocketMoney = 7500
  const cashRemainingInHand = Math.max(0, startingPocketMoney - totalPaidUpfront + recoveredAmount)

  const handleSendSmartNudge = () => {
    setNudgeSentToast('Gentle smart nudge sent! "Hey gang, quick ping for the split whenever you get a sec ⚡"')
    setTimeout(() => {
      setRecoveredAmount(totalGhostDebt)
    }, 1200)
    setTimeout(() => {
      setNudgeSentToast(null)
    }, 4500)
  }

  const handleResetDebts = () => {
    setActiveSplits(['auto', 'pizza', 'canteen'])
    setRecoveredAmount(0)
    setNudgeSentToast(null)
  }

  // =========================================================================
  // EXPERIMENT 04: The 1-Number Safe-To-Spend Engine (Auto Glide)
  // =========================================================================
  const defaultStartingSafe = 340
  const remainingMonthPocketMoney = 5440 // 16 days left in the month
  const [simulatedTodaySpend, setSimulatedTodaySpend] = useState<number>(90)

  const handleSimulateSpend = (amt: number) => {
    setSimulatedTodaySpend((prev) => Math.max(0, prev + amt))
  }

  const handleResetSimulatedSpend = () => {
    setSimulatedTodaySpend(0)
  }

  const remainingSafeToday = defaultStartingSafe - simulatedTodaySpend
  const isTodayOverspent = remainingSafeToday < 0
  const recalibratedTomorrow = isTodayOverspent
    ? Math.max(220, Math.round((remainingMonthPocketMoney - simulatedTodaySpend) / 15))
    : Math.round((remainingMonthPocketMoney - simulatedTodaySpend) / 15)

  return (
    <section className="relative bg-ink-950 text-white overflow-hidden selection:bg-accent/30 selection:text-white">
      {/* Dynamic Background Mesh */}
      <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-ink-900 to-transparent pointer-events-none -z-10" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[1200px] h-[800px] bg-accent/5 rounded-full blur-[200px] pointer-events-none -z-10" />
      <div className="absolute top-2/3 left-1/3 w-[900px] h-[700px] bg-teal-500/5 rounded-full blur-[220px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16">
        {/* Lab Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-20 sm:mb-28">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full badge-glow mb-6 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span className="tracking-wider">REAL COLLEGE STRUGGLES</span>
          </div>

          <h2 className="font-display font-black text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-[1.12] mb-6">
            Why college money vanishes.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-emerald-300 to-teal-300">
              4 honest truths every student faces.
            </span>
          </h2>

          <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
            No judgment, no complicated financial jargon. Just the 4 everyday situations where pocket money slips away without noticing—and how Fiscora protects your peace of mind.
          </p>

          <div className="mt-8 flex items-center justify-center gap-2 text-xs font-mono text-slate-500 animate-bounce">
            <span>Scroll down to see how each situation plays out</span>
            <ChevronDown className="w-4 h-4 text-accent" />
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STAGE 01: The Invisible UPI Leak (Loss Aversion & Frictionless Scanning) */}
        {/* ========================================================================= */}
        <div
          className="relative min-h-[85vh] flex flex-col justify-center py-20 sm:py-28 border-t border-white/5"
        >
          {/* Giant Background Number Watermark */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 text-[140px] sm:text-[220px] lg:text-[280px] font-display font-black text-white/[0.02] select-none pointer-events-none leading-none -z-10">
            01
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            {/* Left Narrative Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent font-mono text-xs font-bold tracking-wider">
                  REALITY 01 OF 04
                </span>
                <span className="text-xs text-slate-400 font-medium">When phone scans don&apos;t feel like real money</span>
              </div>

              <h3 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
                The Invisible Tap:{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  Quick phone scans make spending feel weightless.
                </span>
              </h3>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
                When you hand over physical paper cash, you actually feel it leaving your wallet. But scanning a quick QR code for chai, canteen snacks, or an auto ride feels like clicking a button in a game.
              </p>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider">
                  The Daily Reality
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">
                  You never think twice about ₹30 chai, ₹40 puffs, or ₹60 cold drinks. But by month-end, this painless micro-tapping has silently extracted over half your entire allowance.
                </p>
              </div>

              {/* What Fiscora Fixes Spotlight */}
              <div className="p-5 rounded-2xl bg-accent/[0.08] border border-accent/30 flex items-start gap-4 shadow-glow">
                <div className="p-2.5 rounded-xl bg-accent/20 text-accent shrink-0 border border-accent/40">
                  <ShieldCheck className="w-5 h-5 text-accent" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider flex items-center gap-2">
                    <span>What Fiscora Fixes</span>
                    <span className="px-2 py-0.5 rounded-full bg-accent/20 text-[10px] font-mono text-accent">
                      Conscious Friction
                    </span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed">
                    Fiscora injects a <strong>2-second micro-reflection</strong> into your daily rhythm—instantly showing your live safe-spend runway so every tap stays intentional.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Simulator Column */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-10 rounded-3xl bg-ink-900/90 border border-white/15 backdrop-blur-2xl shadow-card hover:border-accent/40 transition-all duration-300 space-y-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center shrink-0 text-accent shadow-sm">
                      <Coffee className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-white font-bold text-base sm:text-lg">
                        Daily Canteen & Tapri Scans
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        Select your typical daily campus routine:
                      </div>
                    </div>
                  </div>

                  {/* Frequency Controls */}
                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-ink-950 border border-white/10">
                    {[1, 2, 3, 4, 5].map((count) => (
                      <button
                        key={count}
                        onClick={() => setUpiScans(count)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          upiScans === count
                            ? 'bg-accent text-ink-950 shadow-glow scale-105'
                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {count}x/day
                      </button>
                    ))}
                  </div>
                </div>

                {/* Big Dominant Impact Numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                    <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                      Monthly Invisible Drain
                    </div>
                    <div className="font-display font-black text-3xl sm:text-4xl text-rose-400">
                      -₹{monthlyLeak.toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {upiScans} scans/day × ₹{dailySpendPerScan} average snack
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                    <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                      1 Academic Year Vanish
                    </div>
                    <div className="font-display font-black text-3xl sm:text-4xl text-rose-400">
                      -₹{yearlyLeak.toLocaleString('en-IN')}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      Over 10 months of college hostel life
                    </div>
                  </div>
                </div>

                {/* Shock Equivalence Bar */}
                <div className="p-4 rounded-2xl bg-rose-950/25 border border-rose-500/25 flex items-center gap-3 text-rose-300 text-xs sm:text-sm font-mono">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400" />
                  <span>
                    Equivalent to:{' '}
                    <strong className="text-white">
                      {upiScans === 1
                        ? '1 Semester Hostel Mess Fee or Goa Trip with friends'
                        : upiScans === 2
                        ? 'A Brand-New Apple M2 iPad or Laptop upgrade'
                        : 'Over 2 Full Semesters of College Tuition & Exam fees'}
                    </strong>
                  </span>
                </div>

                {/* Protected Buffer Badge */}
                <div className="p-4 rounded-2xl bg-accent/10 border border-accent/30 flex items-center justify-between text-xs sm:text-sm font-mono">
                  <span className="flex items-center gap-2 text-accent font-medium">
                    <ShieldCheck className="w-4 h-4 text-accent" />
                    <span>Fiscora Conscious Cushion:</span>
                  </span>
                  <span className="font-bold text-white">
                    +₹{Math.round(monthlyLeak * 0.55).toLocaleString('en-IN')}/mo saved with 0 starvation
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STAGE 02: The Day 21 Cliff (Hyperbolic Discounting & Present Bias) */}
        {/* ========================================================================= */}
        <div
          className="relative min-h-[85vh] flex flex-col justify-center py-20 sm:py-28 border-t border-white/5"
        >
          {/* Giant Background Number Watermark */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 text-[140px] sm:text-[220px] lg:text-[280px] font-display font-black text-white/[0.02] select-none pointer-events-none leading-none -z-10">
            02
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            {/* Left Narrative Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent font-mono text-xs font-bold tracking-wider">
                  REALITY 02 OF 04
                </span>
                <span className="text-xs text-slate-400 font-medium">Feeling rich on Day 1, broke on Day 21</span>
              </div>

              <h3 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
                The Month-End Cliff:{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  Week 1 feels unlimited. Week 4 is pure panic.
                </span>
              </h3>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
                When monthly allowance hits your account on Day 1, you feel comfortable. You eat out, treat friends, and don&apos;t think twice. But bank apps only show what you have right now, not how long it will last.
              </p>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider">
                  The Month-End Trap
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Students don&apos;t go broke because they don&apos;t care—they go broke because nobody showed them their runway velocity. The 9 days between Day 21 and Day 30 become a stress-filled nightmare of borrowing or skipping meals.
                </p>
              </div>

              {/* What Fiscora Fixes Spotlight */}
              <div className="p-5 rounded-2xl bg-accent/[0.08] border border-accent/30 flex items-start gap-4 shadow-glow">
                <div className="p-2.5 rounded-xl bg-accent/20 text-accent shrink-0 border border-accent/40">
                  <Sparkles className="w-5 h-5 text-accent" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider flex items-center gap-2">
                    <span>What Fiscora Fixes</span>
                    <span className="px-2 py-0.5 rounded-full bg-accent/20 text-[10px] font-mono text-accent">
                      14-Day Early Radar
                    </span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed">
                    Fiscora runs a <strong>live burnout forecast</strong>. If your spend trajectory threatens Day 21, it alerts you gently on Day 7, giving you 14 days to make micro-adjustments with zero panic.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Simulator Column */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-10 rounded-3xl bg-ink-900/90 border border-white/15 backdrop-blur-2xl shadow-card hover:border-accent/40 transition-all duration-300 space-y-6">
                {/* Flight Path Mode Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
                  <span className="text-sm font-mono text-slate-300 font-medium">Compare Trajectories:</span>
                  <div className="flex items-center p-1 bg-ink-950 rounded-xl border border-white/10">
                    <button
                      onClick={() => setRunwayMode('both')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                        runwayMode === 'both'
                          ? 'bg-white/15 text-white border border-white/25 font-bold shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Overlay Both ⚡
                    </button>
                    <button
                      onClick={() => setRunwayMode('blind')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                        runwayMode === 'blind'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Flying Blind 💀
                    </button>
                    <button
                      onClick={() => setRunwayMode('fiscora')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                        runwayMode === 'fiscora'
                          ? 'bg-accent/20 text-accent border border-accent/30 font-bold shadow-glow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      With Fiscora 🚀
                    </button>
                  </div>
                </div>

                {/* Telemetry HUD */}
                <div
                  className={`p-3 sm:p-4 rounded-xl border transition-all ${
                    scrubDay !== null
                      ? 'bg-white/[0.06] border-accent/40 shadow-glow'
                      : 'bg-white/[0.02] border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-mono">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          scrubDay !== null ? 'bg-accent animate-ping' : 'bg-slate-500'
                        }`}
                      />
                      <span className="text-white font-bold">
                        {scrubDay !== null ? `Day ${scrubDay} Telemetry:` : 'Hover or Drag across graph:'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-rose-400 font-semibold">
                        💀 Blind: ₹{getBlindVal(scrubDay ?? 21).toLocaleString()}
                      </span>
                      <span className="text-slate-600">|</span>
                      <span className="text-accent font-semibold">
                        🚀 Fiscora: ₹{getFiscoraVal(scrubDay ?? 21).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Graph Arena */}
                <div
                  className="relative w-full bg-ink-950 rounded-2xl border border-white/10 p-4 sm:p-6 cursor-crosshair touch-none select-none"
                  onMouseMove={handleGraphScrub}
                  onTouchMove={handleGraphScrub}
                  onMouseLeave={() => setScrubDay(null)}
                  onTouchEnd={() => setScrubDay(null)}
                >
                  <svg className="w-full h-72 sm:h-80 lg:h-[340px]" viewBox="0 0 600 320">
                    <defs>
                      {/* Fiscora Area Gradient */}
                      <linearGradient id="fiscora-full-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0.0" />
                      </linearGradient>

                      {/* Blind Area Gradient */}
                      <linearGradient id="blind-full-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Y-Axis Labels */}
                    <text x="50" y="44" fill="rgba(255,255,255,0.45)" fontSize="12" fontFamily="monospace" textAnchor="end">₹8k</text>
                    <text x="50" y="154" fill="rgba(255,255,255,0.35)" fontSize="12" fontFamily="monospace" textAnchor="end">₹4k</text>
                    <text x="50" y="264" fill="#f43f5e" fontSize="12" fontFamily="monospace" fontWeight="bold" textAnchor="end">₹0</text>

                    {/* Horizontal Gridlines */}
                    <line x1="58" y1="40" x2="555" y2="40" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                    <line x1="58" y1="150" x2="555" y2="150" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="4 4" />
                    <line x1="58" y1="260" x2="555" y2="260" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeDasharray="5 5" />

                    {/* X-Axis Day Markers */}
                    <text x="58" y="295" fill="rgba(255,255,255,0.5)" fontSize="12" fontFamily="monospace" textAnchor="start">Day 1</text>
                    <text x="160" y="295" fill="rgba(255,255,255,0.35)" fontSize="12" fontFamily="monospace" textAnchor="middle">Day 7</text>
                    <text x="280" y="295" fill="rgba(255,255,255,0.35)" fontSize="12" fontFamily="monospace" textAnchor="middle">Day 14</text>
                    <text x="400" y="295" fill="#f43f5e" fontSize="12" fontFamily="monospace" fontWeight="bold" textAnchor="middle">Day 21 💀</text>
                    <text x="555" y="295" fill="rgb(var(--accent))" fontSize="12" fontFamily="monospace" fontWeight="bold" textAnchor="end">Day 30 🚀</text>

                    {/* --- PATH 1: WITH FISCORA GLIDE PATH (EMERALD) --- */}
                    {(runwayMode === 'both' || runwayMode === 'fiscora') && (
                      <g className="transition-all duration-500">
                        {/* Area Fill */}
                        <path d="M 55,40 C 200,75 380,150 555,221 L 555,260 L 55,260 Z" fill="url(#fiscora-full-grad)" />
                        {/* Curve Stroke */}
                        <path d="M 55,40 C 200,75 380,150 555,221" fill="none" stroke="rgb(var(--accent))" strokeWidth={runwayMode === 'both' ? '4' : '4.5'} />
                        
                        {/* Day 30 Surplus Milestone Landmark Node */}
                        <circle cx="555" cy="221" r="10" fill="rgba(16, 185, 129, 0.25)" stroke="rgb(var(--accent))" strokeWidth="2" />
                        <circle cx="555" cy="221" r="5" fill="rgb(var(--accent))" />

                        {/* Floating Buffer Badge (Neatly floating above the endpoint) */}
                        <rect x="445" y="172" width="115" height="26" rx="6" fill="#080B10" stroke="rgb(var(--accent))" strokeWidth="1.5" />
                        <text x="502" y="189" fill="rgb(var(--accent))" fontSize="12" fontFamily="monospace" fontWeight="bold" textAnchor="middle">+₹1,420 Buffer</text>
                      </g>
                    )}

                    {/* Ghost Fiscora when in Blind-only mode */}
                    {runwayMode === 'blind' && (
                      <path d="M 55,40 C 200,75 380,150 555,221" fill="none" stroke="rgb(var(--accent))" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.3" />
                    )}

                    {/* --- PATH 2: FLYING BLIND CRASH PATH (ROSE) --- */}
                    {(runwayMode === 'both' || runwayMode === 'blind') && (
                      <g className="transition-all duration-500">
                        {/* Blind Area Fill */}
                        <path d="M 55,40 Q 240,65 400,260 L 555,260 L 55,260 Z" fill="url(#blind-full-grad)" />
                        
                        {/* Steep Drop to Crash */}
                        <path d="M 55,40 Q 240,65 400,260" fill="none" stroke="#f43f5e" strokeWidth={runwayMode === 'both' ? '3.5' : '4'} strokeDasharray="8 4" />
                        
                        {/* Flatline on the Broke Floor (Days 21-30) */}
                        <line x1="400" y1="260" x2="555" y2="260" stroke="#f43f5e" strokeWidth="4" strokeDasharray="4 2" />
                        
                        {/* Flatline Danger Highlight Shading */}
                        <rect x="400" y="254" width="155" height="12" rx="4" fill="rgba(244, 63, 94, 0.25)" />
                        <text x="478" y="246" fill="#f43f5e" fontSize="11" fontFamily="monospace" fontWeight="bold" textAnchor="middle">9 DAYS AT ₹0 💀</text>

                        {/* Day 21 Crash Landmark Node */}
                        <circle cx="400" cy="260" r="10" fill="rgba(244, 63, 94, 0.25)" stroke="#f43f5e" strokeWidth="2" />
                        <circle cx="400" cy="260" r="5.5" fill="#f43f5e" />

                        {/* Crash Pill Tag (Floating cleanly above the drop) */}
                        <rect x="315" y="208" width="85" height="26" rx="6" fill="#080B10" stroke="#f43f5e" strokeWidth="1.5" />
                        <text x="357" y="225" fill="#f43f5e" fontSize="12" fontFamily="monospace" fontWeight="bold" textAnchor="middle">Crash: ₹0</text>
                      </g>
                    )}

                    {/* Ghost Blind when in Fiscora-only mode */}
                    {runwayMode === 'fiscora' && (
                      <>
                        <path d="M 55,40 Q 240,65 400,260" fill="none" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.3" />
                        <line x1="400" y1="260" x2="555" y2="260" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.3" />
                      </>
                    )}

                    {/* Day 1 Start Landmark Node */}
                    <circle cx="55" cy="40" r="8" fill="rgba(255, 255, 255, 0.2)" stroke="#ffffff" strokeWidth="2" />
                    <circle cx="55" cy="40" r="4.5" fill="#ffffff" />
                    <text x="55" y="25" fill="rgba(255,255,255,0.7)" fontSize="11" fontFamily="monospace" textAnchor="middle">Start: ₹8k</text>

                    {/* Interactive Scrub Line */}
                    {scrubDay !== null && (
                      <g>
                        <line x1={getGraphX(scrubDay)} y1="30" x2={getGraphX(scrubDay)} y2="270" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeDasharray="4 4" />
                        <circle cx={getGraphX(scrubDay)} cy={getGraphY(getBlindVal(scrubDay))} r="6" fill="#f43f5e" stroke="#fff" strokeWidth="2.5" />
                        <circle cx={getGraphX(scrubDay)} cy={getGraphY(getFiscoraVal(scrubDay))} r="6" fill="rgb(var(--accent))" stroke="#fff" strokeWidth="2.5" />
                      </g>
                    )}
                  </svg>
                </div>

                {/* Day Milestone Badges */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="text-xs font-mono text-slate-400">Day 1 (Start)</div>
                    <div className="text-sm font-mono font-bold text-white mt-1">₹8,000 pocket money</div>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
                    <div className="text-xs font-mono">Day 21 (Crash 💀)</div>
                    <div className="text-sm font-mono font-bold mt-1">₹0 (Blind Path)</div>
                  </div>
                  <div className="p-3 rounded-xl bg-accent/10 border border-accent/30 text-accent">
                    <div className="text-xs font-mono">Day 30 (Surplus 🚀)</div>
                    <div className="text-sm font-mono font-bold mt-1">+₹1,420 buffer intact</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STAGE 03: The Social Split & Ghost Debt Black Hole (NEW RELATABLE TOPIC!) */}
        {/* ========================================================================= */}
        <div
          className="relative min-h-[85vh] flex flex-col justify-center py-20 sm:py-28 border-t border-white/5"
        >
          {/* Giant Background Number Watermark */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 text-[140px] sm:text-[220px] lg:text-[280px] font-display font-black text-white/[0.02] select-none pointer-events-none leading-none -z-10">
            03
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            {/* Left Narrative Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent font-mono text-xs font-bold tracking-wider">
                  REALITY 03 OF 04
                </span>
                <span className="text-xs text-slate-400 font-medium">&quot;Bhai tu de de, mai shaam ko gpay karta hu&quot;</span>
              </div>

              <h3 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
                Ghost Debt Limbo:{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  When your friends owe you enough to live comfortably.
                </span>
              </h3>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
                In college, you split auto rides, order late-night pizzas, and buy groceries together. One person pays upfront. Friends promise to pay back—then genuinely forget.
              </p>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider">
                  The Awkward Silence
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Asking friends for ₹120 feels socially awkward, so you keep silent. By Day 20, <strong>over ₹2,000 of your money</strong> is locked in friendship limbo. You eat 10-rupee biscuits while your own friends owe you enough to live comfortably!
                </p>
              </div>

              {/* What Fiscora Fixes Spotlight */}
              <div className="p-5 rounded-2xl bg-accent/[0.08] border border-accent/30 flex items-start gap-4 shadow-glow">
                <div className="p-2.5 rounded-xl bg-accent/20 text-accent shrink-0 border border-accent/40">
                  <Users className="w-5 h-5 text-accent" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider flex items-center gap-2">
                    <span>What Fiscora Fixes</span>
                    <span className="px-2 py-0.5 rounded-full bg-accent/20 text-[10px] font-mono text-accent">
                      Ghost Debt Shield
                    </span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed">
                    Fiscora tracks group IOUs automatically and generates <strong>zero-awkwardness, polite friendly nudges</strong>. Your real-time runway reflects money actually available to you—reclaiming your cash before month-end.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Simulator Column */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-10 rounded-3xl bg-ink-900/90 border border-white/15 backdrop-blur-2xl shadow-card hover:border-accent/40 transition-all duration-300 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-5">
                  <div>
                    <div className="text-white font-bold text-base sm:text-lg">
                      Campus Group Bill Simulator
                    </div>
                    <div className="text-xs font-mono text-slate-400">
                      Tap group expenses you paid for upfront:
                    </div>
                  </div>
                  <button
                    onClick={handleResetDebts}
                    className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>

                {/* Interactive Split Scenario Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SPLIT_SCENARIOS.map((item) => {
                    const isSelected = activeSplits.includes(item.id)
                    return (
                      <button
                        key={item.id}
                        onClick={() => toggleSplit(item.id)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-rose-500/10 border-rose-500/40 shadow-sm'
                            : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-2xl">{item.icon}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-white/5 text-slate-500'
                            }`}
                          >
                            {isSelected ? 'YOU PAID UPFRONT' : 'NOT INCLUDED'}
                          </span>
                        </div>
                        <div>
                          <div className="font-bold text-white text-sm">{item.title}</div>
                          <div className="text-xs text-slate-400 font-mono mt-0.5">
                            Total: ₹{item.totalBill} · {item.friendsCount} friends owe ₹{item.friendsOwe}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Real-time Ghost Telemetry */}
                <div className="p-5 rounded-2xl bg-ink-950 border border-white/10 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
                      <div className="text-[11px] font-mono text-slate-400 uppercase">Your True Share</div>
                      <div className="text-xl font-display font-black text-white mt-0.5">
                        ₹{myActualShare} <span className="text-xs text-slate-500 font-normal">of ₹{totalPaidUpfront}</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30">
                      <div className="text-[11px] font-mono text-rose-300 uppercase">Trapped in Limbo 👻</div>
                      <div className="text-xl font-display font-black text-rose-400 mt-0.5">
                        ₹{Math.max(0, totalGhostDebt - recoveredAmount)}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-accent/15 border border-accent/30">
                      <div className="text-[11px] font-mono text-accent uppercase">Actual Cash in Hand</div>
                      <div className="text-xl font-display font-black text-emerald-400 mt-0.5">
                        ₹{cashRemainingInHand}
                      </div>
                    </div>
                  </div>

                  {/* Warning Shock Callout */}
                  {totalGhostDebt > 0 && recoveredAmount === 0 && (
                    <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/25 flex items-center gap-2.5 text-xs font-mono text-rose-300">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>
                        Friend debt shock: <strong>₹{totalGhostDebt}</strong> of your pocket money is trapped! You have to cut meals while waiting.
                      </span>
                    </div>
                  )}

                  {/* Recovered Banner */}
                  {recoveredAmount > 0 && (
                    <div className="p-3.5 rounded-xl bg-accent/20 border border-accent/40 flex items-center gap-2.5 text-xs font-mono text-accent animate-fade-in shadow-glow">
                      <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                      <span>
                        All <strong>₹{recoveredAmount}</strong> recovered & restored to your active monthly runway!
                      </span>
                    </div>
                  )}

                  {/* Fiscora Auto Nudge Action */}
                  <div className="pt-2">
                    <button
                      onClick={handleSendSmartNudge}
                      disabled={recoveredAmount > 0 || totalGhostDebt === 0}
                      className={`w-full py-4 rounded-xl text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        recoveredAmount > 0 || totalGhostDebt === 0
                          ? 'bg-white/10 text-slate-500 cursor-not-allowed'
                          : 'bg-accent text-ink-950 shadow-glow hover:brightness-110 active:scale-[0.99]'
                      }`}
                    >
                      <Send className="w-4 h-4 fill-ink-950" />
                      <span>
                        {recoveredAmount > 0
                          ? 'Debts Settled & Runway Restored'
                          : `Reclaim ₹${totalGhostDebt} with Fiscora Polite Smart Nudge`}
                      </span>
                    </button>
                  </div>

                  {/* Live Toast */}
                  {nudgeSentToast && (
                    <div className="p-3 rounded-xl bg-accent/15 border border-accent/40 text-xs font-mono text-accent text-center animate-fade-in flex items-center justify-center gap-2 shadow-glow">
                      <MessageSquare className="w-4 h-4 text-accent shrink-0" />
                      <span>{nudgeSentToast}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STAGE 04: The 1-Number Safe-To-Spend Engine (Decision Fatigue & Auto Glide) */}
        {/* ========================================================================= */}
        <div
          className="relative min-h-[85vh] flex flex-col justify-center py-20 sm:py-28 border-t border-white/5"
        >
          {/* Giant Background Number Watermark */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 text-[140px] sm:text-[220px] lg:text-[280px] font-display font-black text-white/[0.02] select-none pointer-events-none leading-none -z-10">
            04
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            {/* Left Narrative Column */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent font-mono text-xs font-bold tracking-wider">
                  REALITY 04 OF 04
                </span>
                <span className="text-xs text-slate-400 font-medium">One clean daily number instead of 15 stressful envelopes</span>
              </div>

              <h3 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight">
                Safe to Spend Today:{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  Know what you can spend with zero guilt.
                </span>
              </h3>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
                Traditional finance apps demand you track 15 separate envelopes: Entertainment, Groceries, Commute, Books. Overspending ₹30 on one category triggers guilt and total abandonment.
              </p>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider">
                  The Zero-Guilt Daily Pace
                </div>
                <p className="text-slate-400 text-sm leading-relaxed">
                  You only need to know ONE metric every morning: <strong>&quot;How much can I safely spend today without wrecking Day 30?&quot;</strong> If you splurge on pizza today, Fiscora automatically recalibrates tomorrow.
                </p>
              </div>

              {/* What Fiscora Fixes Spotlight */}
              <div className="p-5 rounded-2xl bg-accent/[0.08] border border-accent/30 flex items-start gap-4 shadow-glow">
                <div className="p-2.5 rounded-xl bg-accent/20 text-accent shrink-0 border border-accent/40">
                  <CheckCircle2 className="w-5 h-5 text-accent" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider flex items-center gap-2">
                    <span>What Fiscora Fixes</span>
                    <span className="px-2 py-0.5 rounded-full bg-accent/20 text-[10px] font-mono text-accent">
                      Dynamic Auto-Glide
                    </span>
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed">
                    Fiscora calculates your daily safe ceiling automatically (Remaining Pocket Money ÷ Days Left). Zero 15-category spreadsheets. Zero guilt. Complete peace of mind.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Simulator Column */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-10 rounded-3xl bg-ink-900/90 border border-white/15 backdrop-blur-2xl shadow-card hover:border-accent/40 transition-all duration-300 space-y-6">
                {/* Traditional Contrast Strip */}
                <div className="p-3.5 rounded-xl bg-ink-950 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-rose-400 font-medium">
                    15 Rigid Buckets: 1 overspent chai triggers &quot;Budget failed!&quot; guilt spiral 🚨
                  </span>
                  <span className="text-slate-500">90% of students quit</span>
                </div>

                {/* The Fiscora Hero Zen Card: Dominant Safe-To-Spend Number */}
                <div
                  className={`p-6 sm:p-8 rounded-2xl border text-center transition-all flex flex-col justify-between shadow-glow ${
                    isTodayOverspent ? 'bg-amber-500/10 border-amber-500/40' : 'bg-accent/10 border-accent/40'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-accent uppercase tracking-wider font-bold">Safe to spend today</span>
                      <span className="text-slate-400">Total Pocket Money: ₹5,440 (16d left)</span>
                    </div>
                    <div className="font-display font-black text-5xl sm:text-6xl text-white tracking-tight py-3">
                      ₹{Math.max(0, remainingSafeToday)}
                    </div>
                    <div className="text-xs sm:text-sm font-mono text-slate-300">
                      Spent today: <span className="text-white font-bold font-mono">₹{simulatedTodaySpend}</span> of ₹{defaultStartingSafe} safe allowance
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 text-xs sm:text-sm font-mono">
                    {isTodayOverspent ? (
                      <div className="text-amber-300 flex items-center justify-center gap-1.5 font-medium">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>🛡️ Auto-Glide Recalibrated: Tomorrow adjusts to ₹{recalibratedTomorrow}/day · Safe to Day 30!</span>
                      </div>
                    ) : (
                      <div className="text-emerald-400 flex items-center justify-center gap-1.5 font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>✨ Spend ₹{remainingSafeToday} more today with 0 guilt · Month buffer intact</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Tactile Spend Buttons */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                    <span className="text-slate-300 font-medium">Test Realistic Purchases Today:</span>
                    <button
                      onClick={handleResetSimulatedSpend}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Day (₹0)
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      onClick={() => handleSimulateSpend(20)}
                      className="py-3.5 px-4 rounded-xl bg-white/[0.03] hover:bg-accent/20 hover:text-accent border border-white/10 text-xs sm:text-sm font-mono font-medium text-slate-300 text-center cursor-pointer active:scale-95 transition-all"
                    >
                      +₹20 Chai ☕
                    </button>
                    <button
                      onClick={() => handleSimulateSpend(80)}
                      className="py-3.5 px-4 rounded-xl bg-white/[0.03] hover:bg-accent/20 hover:text-accent border border-white/10 text-xs sm:text-sm font-mono font-medium text-slate-300 text-center cursor-pointer active:scale-95 transition-all"
                    >
                      +₹80 Lunch 🍱
                    </button>
                    <button
                      onClick={() => handleSimulateSpend(50)}
                      className="py-3.5 px-4 rounded-xl bg-white/[0.03] hover:bg-accent/20 hover:text-accent border border-white/10 text-xs sm:text-sm font-mono font-medium text-slate-300 text-center cursor-pointer active:scale-95 transition-all"
                    >
                      +₹50 Auto 🚌
                    </button>
                    <button
                      onClick={() => handleSimulateSpend(200)}
                      className="py-3.5 px-4 rounded-xl bg-white/[0.03] hover:bg-rose-500/20 hover:text-rose-400 border border-white/10 text-xs sm:text-sm font-mono font-medium text-slate-300 text-center cursor-pointer active:scale-95 transition-all"
                    >
                      +₹200 Pizza 🍕
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* Full-Width Commanding CTA Deck */}
        {/* ========================================================================= */}
        <div className="mt-24 p-8 sm:p-12 lg:p-16 rounded-3xl bg-gradient-to-r from-white/[0.04] via-accent/[0.05] to-white/[0.02] border border-white/15 flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left shadow-2xl relative overflow-hidden">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 text-accent text-xs font-mono font-bold border border-accent/30">
              <Zap className="w-3.5 h-3.5 fill-accent" />
              <span>THE ZERO-STRESS MONEY ENGINE</span>
            </div>
            <h4 className="font-display font-black text-2xl sm:text-4xl text-white tracking-tight">
              Ready to break the broke student loop forever?
            </h4>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              No spreadsheets. No bank passwords. Zero math anxiety. Experience the live web app built exclusively for how college students actually live.
            </p>
          </div>

          <button
            onClick={onOpenRedirect}
            className="w-full lg:w-auto btn-accent px-8 py-4 sm:px-12 sm:py-5 rounded-2xl text-sm sm:text-base font-display flex items-center justify-center gap-3 shrink-0 cursor-pointer shadow-glow-lg hover:brightness-110 active:scale-95 transition-all"
          >
            <Zap className="w-5 h-5 fill-ink-950" />
            <span>Launch Fiscora Web App</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  )
}
