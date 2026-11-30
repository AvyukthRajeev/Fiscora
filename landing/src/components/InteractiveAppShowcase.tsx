import React, { useState, useEffect } from 'react'
import {
  House,
  ReceiptText,
  Lightbulb,
  Coins,
  ShieldCheck,
  Flame,
  Zap,
  Check,
  RotateCcw,
  Sparkles,
  Lock,
  Laptop,
  Tablet,
  Smartphone,
  ChevronRight,
  Wifi,
  Battery,
  Plus,
  X,
  Trash2,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { playClickSound, playSuccessChime } from '../utils/audio'

interface MockTransaction {
  id: string
  title: string
  category: string
  amount: number
  date: string
  time: string
  needVsWant: 'need' | 'want'
  color: string
  iconText: string
}

interface SavingsPot {
  id: string
  name: string
  icon: string
  current: number
  target: number
  color: string
  category: string
}

interface InteractiveAppShowcaseProps {
  onOpenRedirect: () => void
}

const QUICK_PRESETS = [
  { id: 'snack', label: 'Snack', icon: '🍪', color: '#FACC15', cat: 'Snacks', suggestedAmount: 40, needVsWant: 'want' as const },
  { id: 'drink', label: 'Drink', icon: '☕', color: '#FBBF24', cat: 'Canteen', suggestedAmount: 30, needVsWant: 'want' as const },
  { id: 'medicine', label: 'Medicine', icon: '💊', color: '#F87171', cat: 'Medical', suggestedAmount: 120, needVsWant: 'need' as const },
  { id: 'travel', label: 'Travel', icon: '🚌', color: '#38BDF8', cat: 'Travel', suggestedAmount: 50, needVsWant: 'need' as const },
  { id: 'food', label: 'Food', icon: '🍴', color: '#FB923C', cat: 'Food', suggestedAmount: 140, needVsWant: 'need' as const },
  { id: 'shopping', label: 'Shopping', icon: '🛍️', color: '#E879F9', cat: 'Shopping', suggestedAmount: 250, needVsWant: 'want' as const },
]

export const InteractiveAppShowcase: React.FC<InteractiveAppShowcaseProps> = ({ onOpenRedirect }) => {
  // Auto-detect visitor's device on initial load
  const [deviceMode, setDeviceMode] = useState<'laptop' | 'tablet' | 'mobile'>('laptop')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const width = window.innerWidth
      if (width < 640) {
        setDeviceMode('mobile')
      } else if (width < 1024) {
        setDeviceMode('tablet')
      } else {
        setDeviceMode('laptop')
      }
    }
  }, [])

  const [activeTab, setActiveTab] = useState<'home' | 'transactions' | 'insights' | 'savings'>('home')

  const initialBalance = 4240
  const initialSpent = 3760
  const [balance, setBalance] = useState(initialBalance)
  const [spent, setSpent] = useState(initialSpent)
  const [streak, setStreak] = useState(8)
  const [safeToday, setSafeToday] = useState(340)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const initialTransactions: MockTransaction[] = [
    {
      id: '1',
      title: 'Campus Cold Coffee',
      category: 'Canteen',
      amount: 120,
      date: 'Today',
      time: '11:15 AM',
      needVsWant: 'want',
      color: '#FBBF24',
      iconText: '☕',
    },
    {
      id: '2',
      title: 'Metro Smart Card Recharge',
      category: 'Travel',
      amount: 100,
      date: 'Today',
      time: '08:45 AM',
      needVsWant: 'need',
      color: '#38BDF8',
      iconText: '🚌',
    },
    {
      id: '3',
      title: 'Assignment Photocopy & Xerox',
      category: 'Academics',
      amount: 60,
      date: 'Yesterday',
      time: '04:20 PM',
      needVsWant: 'need',
      color: '#34D399',
      iconText: '📄',
    },
  ]
  const [transactions, setTransactions] = useState<MockTransaction[]>(initialTransactions)

  const initialPots: SavingsPot[] = [
    { id: '1', name: 'Tech Fest & Concert', icon: '🎟️', current: 1800, target: 2500, color: '#38BDF8', category: 'Events' },
    { id: '2', name: 'ANC Wireless Earbuds', icon: '🎧', current: 2100, target: 3500, color: '#A855F7', category: 'Gadgets' },
    { id: '3', name: 'Hostel Emergency Stash', icon: '🛡️', current: 1500, target: 2000, color: '#10B981', category: 'Safety' },
  ]
  const [pots, setPots] = useState<SavingsPot[]>(initialPots)
  const [txFilter, setTxFilter] = useState<'all' | 'need' | 'want'>('all')

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => {
      setToastMsg(null)
    }, 2500)
  }

  const handleTabChange = (tab: 'home' | 'transactions' | 'insights' | 'savings') => {
    playClickSound()
    setActiveTab(tab)
  }

  const [activeModalItem, setActiveModalItem] = useState<(typeof QUICK_PRESETS)[0] | null>(null)
  const [modalAmountStr, setModalAmountStr] = useState<string>('40')

  const handleOpenLogModal = (item: (typeof QUICK_PRESETS)[0]) => {
    playClickSound()
    setActiveModalItem(item)
    setModalAmountStr(String(item.suggestedAmount))
  }

  const handleConfirmLog = (item: (typeof QUICK_PRESETS)[0], customAmt: number) => {
    if (customAmt <= 0) return
    playSuccessChime()
    const newTx: MockTransaction = {
      id: String(Date.now()),
      title: `${item.label} (${item.cat})`,
      category: item.cat,
      amount: customAmt,
      date: 'Just now',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      needVsWant: item.needVsWant,
      color: item.color,
      iconText: item.icon,
    }

    setBalance((prev) => Math.max(0, prev - customAmt))
    setSpent((prev) => prev + customAmt)
    setSafeToday((prev) => Math.max(0, prev - Math.round(customAmt / 14)))
    setStreak((prev) => prev + 1)
    setTransactions((prev) => [newTx, ...prev])

    showToast(`Logged ₹${customAmt} · ${item.label}`)
    setActiveModalItem(null)

    confetti({
      particleCount: 25,
      spread: 45,
      origin: { y: 0.6 },
      colors: ['#10b981', '#38bdf8', '#8b5cf6'],
    })
  }

  const handleDeleteTransaction = (id: string) => {
    const tx = transactions.find((t) => t.id === id)
    if (!tx) return
    playClickSound()
    setTransactions((prev) => prev.filter((t) => t.id !== id))
    setBalance((prev) => prev + tx.amount)
    setSpent((prev) => Math.max(0, prev - tx.amount))
    showToast(`Removed entry · Refunded ₹${tx.amount}`)
  }

  const handleDepositToPot = (potId: string, amount: number = 100) => {
    if (balance < amount) {
      showToast('Insufficient wallet balance to stash!')
      return
    }
    playSuccessChime()
    setPots((prev) =>
      prev.map((pot) => {
        if (pot.id === potId) {
          return { ...pot, current: Math.min(pot.target, pot.current + amount) }
        }
        return pot
      })
    )
    setBalance((prev) => Math.max(0, prev - amount))
    showToast(`Stashed ₹${amount} into pot!`)
    confetti({
      particleCount: 30,
      spread: 45,
      origin: { y: 0.6 },
      colors: ['#34D399', '#38BDF8', '#FBBF24'],
    })
  }

  const handleReset = () => {
    playClickSound()
    setBalance(initialBalance)
    setSpent(initialSpent)
    setStreak(8)
    setSafeToday(340)
    setTransactions(initialTransactions)
    setPots(initialPots)
    setActiveTab('home')
    setTxFilter('all')
    showToast('Simulation reset to initial state')
  }

  // Filtered transactions for ledger
  const filteredTransactions = transactions.filter((tx) => {
    if (txFilter === 'need') return tx.needVsWant === 'need'
    if (txFilter === 'want') return tx.needVsWant === 'want'
    return true
  })

  // Dynamic calculations for insights
  const needsTotal = transactions.filter((t) => t.needVsWant === 'need').reduce((sum, t) => sum + t.amount, 0)
  const wantsTotal = transactions.filter((t) => t.needVsWant === 'want').reduce((sum, t) => sum + t.amount, 0)
  const totalTx = needsTotal + wantsTotal || 1
  const needsPercent = Math.round((needsTotal / totalTx) * 100)
  const wantsPercent = 100 - needsPercent

  const renderQuickLogModal = () => {
    if (!activeModalItem) return null
    const currentVal = Math.max(1, parseInt(modalAmountStr, 10) || activeModalItem.suggestedAmount)

    return (
      <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in select-none">
        <div className="bg-ink-900 border border-white/15 rounded-2xl p-4 w-full max-w-xs shadow-2xl space-y-3 animate-scale-in text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-xl p-2 rounded-xl" style={{ backgroundColor: `${activeModalItem.color}25` }}>
                {activeModalItem.icon}
              </span>
              <div>
                <div className="text-sm font-bold text-white">Log {activeModalItem.label}</div>
                <div className="text-[10px] font-mono text-slate-400">Costs vary — enter what you paid</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModalItem(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="text-[10px] font-mono text-slate-400 block mb-1 uppercase tracking-wider">Amount (₹)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-400">₹</span>
              <input
                type="number"
                value={modalAmountStr}
                onChange={(e) => setModalAmountStr(e.target.value)}
                placeholder={String(activeModalItem.suggestedAmount)}
                autoFocus
                className="w-full bg-ink-950 border border-white/15 rounded-xl py-2 pl-8 pr-3 text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Fast Chips */}
          <div className="flex gap-1.5">
            {[20, 40, 80, 150].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setModalAmountStr(String(chip))}
                className="flex-1 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-mono text-slate-300 border border-white/5 hover:border-accent/40 cursor-pointer"
              >
                ₹{chip}
              </button>
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveModalItem(null)}
              className="flex-1 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleConfirmLog(activeModalItem, currentVal)}
              className="flex-1 py-2 rounded-xl bg-accent text-slate-950 font-bold text-xs hover:bg-accent-soft transition-all shadow-glow flex items-center justify-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Confirm ₹{currentVal}</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section id="workable-demo" className="py-20 sm:py-28 relative bg-ink-950 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-glow mb-4 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>CROSS-PLATFORM LIVE SIMULATOR</span>
          </div>
          <h2 className="font-display font-black text-2xl sm:text-4xl lg:text-5xl text-white tracking-tight leading-tight mb-4">
            Optimized for laptops, tablets, and phones.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-accent-soft">
              Switch anytime.
            </span>
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Fiscora adapts dynamically to every screen size. Tap below to preview the interface across all your devices.
          </p>

          {/* Interactive Device Viewport Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-ink-900 border border-white/10 rounded-2xl mt-6 shadow-xl backdrop-blur-md max-w-sm sm:max-w-none mx-auto">
            <button
              onClick={() => {
                setDeviceMode('laptop')
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
                deviceMode === 'laptop'
                  ? 'bg-accent/20 text-accent border border-accent/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Laptop className="w-4 h-4" />
              <span>Laptop (1280px)</span>
            </button>
            <button
              onClick={() => {
                setDeviceMode('tablet')
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
                deviceMode === 'tablet'
                  ? 'bg-accent/20 text-accent border border-accent/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Tablet className="w-4 h-4" />
              <span>Tablet (768px)</span>
            </button>
            <button
              onClick={() => {
                setDeviceMode('mobile')
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-mono font-semibold transition-all cursor-pointer ${
                deviceMode === 'mobile'
                  ? 'bg-accent/20 text-accent border border-accent/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobile (375px)</span>
            </button>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* VIEWPORT 1: LAPTOP VIEWPORT */}
        {/* ------------------------------------------------------------- */}
        {deviceMode === 'laptop' && (
          <div className="w-full overflow-x-auto pb-4 scrollbar-none">
            <div className="min-w-[760px] lg:min-w-0 max-w-5xl mx-auto rounded-3xl bg-ink-900 border border-white/10 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.8)] overflow-hidden animate-scale-in">
              {/* macOS Chrome Header */}
              <div className="px-4 py-3 bg-ink-950/90 border-b border-white/[0.08] flex items-center justify-between gap-4 select-none">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
                  <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                  <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
                </div>
                <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-white/[0.04] border border-white/5 text-[11px] font-mono text-slate-400">
                  <Lock className="w-3 h-3 text-emerald-400" />
                  <span>fiscora.app / {activeTab === 'home' ? 'dashboard' : activeTab} (Desktop)</span>
                </div>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-mono text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Desktop Layout */}
              <div className="grid grid-cols-12 min-h-[540px]">
                {/* Left Sidebar */}
                <aside className="col-span-3 bg-ink-950/60 p-4 border-r border-white/[0.08] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
                      <img src="/fiscora-mark.svg" alt="Fiscora" className="w-6 h-6" />
                      <span className="font-display font-bold text-white text-base tracking-tight">FISCORA</span>
                    </div>
                    <nav className="space-y-1">
                      <button
                        onClick={() => handleTabChange('home')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                          activeTab === 'home' ? 'bg-accent/15 text-accent border border-accent/30 font-bold' : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <House className="w-4 h-4" />
                        <span>Home</span>
                      </button>
                      <button
                        onClick={() => handleTabChange('transactions')}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                          activeTab === 'transactions' ? 'bg-accent/15 text-accent border border-accent/30 font-bold' : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <ReceiptText className="w-4 h-4" />
                          <span>Transactions</span>
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-300">{transactions.length}</span>
                      </button>
                      <button
                        onClick={() => handleTabChange('insights')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                          activeTab === 'insights' ? 'bg-accent/15 text-accent border border-accent/30 font-bold' : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <Lightbulb className="w-4 h-4" />
                        <span>Insights</span>
                      </button>
                      <button
                        onClick={() => handleTabChange('savings')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                          activeTab === 'savings' ? 'bg-accent/15 text-accent border border-accent/30 font-bold' : 'text-slate-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <Coins className="w-4 h-4" />
                        <span>Savings Pots</span>
                      </button>
                    </nav>
                  </div>
                  <div className="pt-3 border-t border-white/[0.08] flex items-center gap-2.5 px-2">
                    <div className="w-7 h-7 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-bold text-xs">S</div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">Alex Rivera</div>
                      <div className="text-[9px] font-mono text-slate-400 truncate">BITS Pilani</div>
                    </div>
                  </div>
                </aside>

                {/* Main Content Area */}
                <main className="col-span-9 p-5 bg-ink-900/90 relative min-h-[540px] flex flex-col justify-between">
                  {toastMsg && (
                    <div className="absolute top-4 right-4 z-30 px-3 py-1.5 rounded-xl bg-ink-950 border border-accent/40 text-xs font-mono text-accent flex items-center gap-2 shadow-2xl animate-fade-up">
                      <Check className="w-3.5 h-3.5" />
                      <span>{toastMsg}</span>
                    </div>
                  )}

                  {renderQuickLogModal()}

                  {/* TAB 1: HOME DASHBOARD */}
                  {activeTab === 'home' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Quick Expense Log */}
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                        <div className="flex items-center justify-between mb-2 px-1">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                            <Zap size={13} className="text-accent fill-accent" />
                            Quick Expense Log
                          </span>
                          <span className="text-[10px] font-mono text-accent">Tap category to enter cost ⚡</span>
                        </div>
                        <div className="grid grid-cols-6 gap-2">
                          {QUICK_PRESETS.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => handleOpenLogModal(item)}
                              className="flex flex-col items-center gap-1 rounded-xl p-2 bg-white/[0.02] hover:bg-white/[0.08] border border-white/5 hover:border-accent/40 transition-all active:scale-95 cursor-pointer group"
                            >
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg text-sm" style={{ backgroundColor: `${item.color}20` }}>
                                {item.icon}
                              </span>
                              <span className="text-[10px] font-medium text-slate-300">{item.label}</span>
                              <span className="text-[9px] font-mono text-slate-400 group-hover:text-accent font-semibold">+ Enter cost</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Dashboard Grid */}
                      <div className="grid grid-cols-12 gap-4">
                        <div className="col-span-7 space-y-4">
                          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="text-[10px] font-mono uppercase text-slate-400">Balance this month</span>
                                <div className="font-display text-3xl font-black text-white mt-0.5">₹{balance.toLocaleString()}</div>
                              </div>
                              <div className="flex flex-col items-center rounded-xl bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 text-center">
                                <span className="text-[9px] font-mono uppercase text-slate-400">HABIT</span>
                                <span className="font-display text-xl font-black text-accent">{streak * 11}</span>
                                <span className="text-[9px] text-slate-300">Rock-solid</span>
                              </div>
                            </div>
                            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-2 text-left text-[9px] font-mono text-slate-400">
                              <div>Income <span className="block font-display font-semibold text-xs text-emerald-400">+₹8,000</span></div>
                              <div>Spent <span className="block font-display font-semibold text-xs text-rose-400">-₹{spent.toLocaleString()}</span></div>
                              <div>Pace <span className="block font-display font-semibold text-xs text-slate-300">₹200/d</span></div>
                            </div>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center">
                                <ShieldCheck size={18} />
                              </div>
                              <div>
                                <div className="text-xs font-bold text-white">Safe to spend today</div>
                                <div className="text-[10px] text-slate-400">out 28 Sep · current pace</div>
                              </div>
                            </div>
                            <div className="font-display text-lg font-bold text-accent">₹{safeToday}</div>
                          </div>
                        </div>

                        <div className="col-span-5 p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-mono text-slate-400">RECENT TRANSACTIONS</span>
                              <button
                                onClick={() => handleTabChange('transactions')}
                                className="text-[10px] font-mono text-accent hover:underline cursor-pointer"
                              >
                                View all →
                              </button>
                            </div>
                            <div className="space-y-1.5 max-h-36 overflow-y-auto">
                              {transactions.slice(0, 3).map((tx) => (
                                <div key={tx.id} className="flex items-center justify-between p-1.5 rounded-lg bg-white/[0.02] text-xs">
                                  <div className="flex items-center gap-2">
                                    <span>{tx.iconText}</span>
                                    <span className="text-slate-200 truncate max-w-[90px]">{tx.title}</span>
                                  </div>
                                  <span className="font-mono text-rose-400 font-bold">-₹{tx.amount}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="pt-2 border-t border-white/5 text-[10px] font-mono text-slate-400 flex items-center justify-between">
                            <span>Total logged:</span>
                            <span className="text-white font-bold">{transactions.length} items</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: TRANSACTIONS LEDGER */}
                  {activeTab === 'transactions' && (
                    <div className="space-y-3 animate-fade-in">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display font-bold text-white text-base">Transactions Ledger</h3>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-accent/20 text-accent font-bold">
                              {filteredTransactions.length} of {transactions.length}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                            Total Spent: <span className="text-rose-400 font-bold font-mono">₹{spent.toLocaleString()}</span> · Wallet Balance: <span className="text-emerald-400 font-bold font-mono">₹{balance.toLocaleString()}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-ink-950 border border-white/10">
                          <button
                            onClick={() => setTxFilter('all')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                              txFilter === 'all' ? 'bg-accent/20 text-accent font-bold shadow-sm' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            All ({transactions.length})
                          </button>
                          <button
                            onClick={() => setTxFilter('need')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                              txFilter === 'need' ? 'bg-emerald-500/20 text-emerald-400 font-bold shadow-sm' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Needs
                          </button>
                          <button
                            onClick={() => setTxFilter('want')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer ${
                              txFilter === 'want' ? 'bg-amber-500/20 text-amber-400 font-bold shadow-sm' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Wants
                          </button>
                        </div>
                      </div>

                      {/* Transaction List */}
                      <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                        {filteredTransactions.length === 0 ? (
                          <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl">
                            <ReceiptText className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                            <p className="text-slate-400 text-xs font-mono">No transactions in this filter.</p>
                          </div>
                        ) : (
                          filteredTransactions.map((tx) => (
                            <div
                              key={tx.id}
                              className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.06] border border-white/5 transition-all"
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  className="w-8 h-8 rounded-xl flex items-center justify-center text-base"
                                  style={{ backgroundColor: `${tx.color}20` }}
                                >
                                  {tx.iconText}
                                </span>
                                <div>
                                  <div className="text-xs font-bold text-white flex items-center gap-2">
                                    <span>{tx.title}</span>
                                    <span
                                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded uppercase ${
                                        tx.needVsWant === 'need'
                                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                      }`}
                                    >
                                      {tx.needVsWant}
                                    </span>
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                    {tx.date} · {tx.time} · <span className="text-slate-300">{tx.category}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-mono text-xs font-bold text-rose-400">-₹{tx.amount}</span>
                                <button
                                  onClick={() => handleDeleteTransaction(tx.id)}
                                  title="Delete transaction and refund balance"
                                  className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Quick Footer */}
                      <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
                        <span className="text-[11px] font-mono text-slate-400">Need to log something new?</span>
                        <button
                          onClick={() => handleOpenLogModal(QUICK_PRESETS[0])}
                          className="px-3 py-1 rounded-lg bg-accent/15 hover:bg-accent/25 text-accent font-mono text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={12} />
                          <span>+ Quick Log Expense</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: INSIGHTS & ANALYTICS */}
                  {activeTab === 'insights' && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div>
                          <h3 className="font-display font-bold text-white text-base">Runway & Spending Psychology</h3>
                          <p className="text-[11px] font-mono text-slate-400 mt-0.5">Alex's September Campus Pace & Needs vs Wants</p>
                        </div>
                        <div className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-semibold flex items-center gap-1.5">
                          <ShieldCheck size={14} />
                          <span>Safe Runway: 21 Days</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                          <span className="text-[10px] font-mono uppercase text-slate-400">Burnout Forecast</span>
                          <div className="font-display text-2xl font-black text-white mt-1">28 Sep</div>
                          <div className="text-[10px] text-emerald-400 font-mono mt-1">Paced to last the month</div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                          <span className="text-[10px] font-mono uppercase text-slate-400">Needs vs Wants</span>
                          <div className="font-display text-2xl font-black text-accent mt-1">
                            {needsPercent}% <span className="text-xs text-slate-400 font-normal">Needs</span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-1">{wantsPercent}% Wants</div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                          <span className="text-[10px] font-mono uppercase text-slate-400">Discipline Streak</span>
                          <div className="font-display text-2xl font-black text-amber-400 mt-1">
                            {streak} <span className="text-xs text-slate-400 font-normal">Days</span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-1">Top 8% on campus</div>
                        </div>
                      </div>

                      {/* Needs vs Wants Bar */}
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                            Needs: ₹{needsTotal.toLocaleString()} ({needsPercent}%)
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                            Wants: ₹{wantsTotal.toLocaleString()} ({wantsPercent}%)
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-ink-950 overflow-hidden flex border border-white/10">
                          <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${needsPercent}%` }} />
                          <div className="bg-amber-400 transition-all duration-500" style={{ width: `${wantsPercent}%` }} />
                        </div>
                      </div>

                      {/* AI Advisor Card */}
                      <div className="p-3.5 rounded-2xl bg-accent/10 border border-accent/25 flex items-start gap-3">
                        <Sparkles className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                        <div>
                          <div className="text-xs font-bold text-white">Campus Advisor Recommendation</div>
                          <div className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                            "You are currently burning <strong className="text-white font-mono">₹200/day</strong>. Your safe daily allowance is{' '}
                            <strong className="text-accent font-mono">₹{safeToday}</strong>. If you avoid non-essential canteen surges this weekend, you will finish September with over ₹1,800 intact."
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: SAVINGS POTS */}
                  {activeTab === 'savings' && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <div>
                          <h3 className="font-display font-bold text-white text-base">Student Savings Pots</h3>
                          <p className="text-[11px] font-mono text-slate-400 mt-0.5">Stash leftover change from daily budget into micro-goals</p>
                        </div>
                        <div className="text-xs font-mono text-slate-300">
                          Available Wallet: <span className="text-accent font-bold font-mono">₹{balance.toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {pots.map((pot) => {
                          const pct = Math.min(100, Math.round((pot.current / pot.target) * 100))
                          return (
                            <div key={pot.id} className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between mb-2.5">
                                  <span className="text-2xl p-2 rounded-xl bg-white/[0.04] border border-white/5">{pot.icon}</span>
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-slate-300">
                                    {pot.category}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-white truncate">{pot.name}</div>
                                <div className="text-[10px] font-mono text-slate-400 mt-1">
                                  ₹{pot.current.toLocaleString()} / ₹{pot.target.toLocaleString()}
                                </div>
                                <div className="w-full h-2 rounded-full bg-ink-950 overflow-hidden mt-3 border border-white/10">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${pct}%`, backgroundColor: pot.color }}
                                  />
                                </div>
                                <div className="text-right text-[9px] font-mono text-slate-400 mt-1">{pct}% achieved</div>
                              </div>

                              <button
                                onClick={() => handleDepositToPot(pot.id, 100)}
                                className="mt-3.5 w-full py-1.5 rounded-xl bg-white/5 hover:bg-accent hover:text-ink-950 text-xs font-mono font-bold text-slate-200 border border-white/10 hover:border-accent transition-all cursor-pointer flex items-center justify-center gap-1 active:scale-95"
                              >
                                <Plus size={12} />
                                <span>Stash ₹100</span>
                              </button>
                            </div>
                          )
                        })}
                      </div>

                      <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                        <span>💡 Tip: Stashing transfers money from your wallet into protected pots.</span>
                        <button
                          onClick={handleReset}
                          className="text-slate-400 hover:text-white underline cursor-pointer"
                        >
                          Reset pots
                        </button>
                      </div>
                    </div>
                  )}
                </main>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEWPORT 2: TABLET VIEWPORT */}
        {/* ------------------------------------------------------------- */}
        {deviceMode === 'tablet' && (
          <div className="w-full overflow-x-auto pb-4 scrollbar-none">
            <div className="min-w-[580px] sm:min-w-0 max-w-2xl mx-auto rounded-[2rem] bg-ink-900 border-4 border-white/15 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.8)] overflow-hidden p-3 animate-scale-in">
              {/* Tablet Top Camera Pin */}
              <div className="flex justify-center mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-ink-950 border border-white/10" />
              </div>

              <div className="rounded-2xl bg-ink-950 overflow-hidden border border-white/10 p-4">
                {/* Tablet Header */}
                <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-bold text-xs">S</div>
                    <div>
                      <div className="text-xs font-bold text-white">Alex Rivera (Tablet View)</div>
                      <div className="text-[10px] font-mono text-slate-400">BITS Pilani · fiscora.app/{activeTab}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-mono font-semibold flex items-center gap-1">
                      <Flame className="w-3 h-3" /> {streak}d
                    </span>
                    <button onClick={handleReset} className="p-1 rounded bg-white/5 text-slate-400 hover:text-white cursor-pointer" title="Reset">
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Tablet Tab Switcher Bar */}
                <div className="flex items-center gap-1.5 p-1 bg-ink-900 border border-white/10 rounded-xl mb-4">
                  <button
                    onClick={() => handleTabChange('home')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                      activeTab === 'home' ? 'bg-accent/20 text-accent border border-accent/40' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Home
                  </button>
                  <button
                    onClick={() => handleTabChange('transactions')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                      activeTab === 'transactions' ? 'bg-accent/20 text-accent border border-accent/40' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Transactions ({transactions.length})
                  </button>
                  <button
                    onClick={() => handleTabChange('insights')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                      activeTab === 'insights' ? 'bg-accent/20 text-accent border border-accent/40' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Insights
                  </button>
                  <button
                    onClick={() => handleTabChange('savings')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                      activeTab === 'savings' ? 'bg-accent/20 text-accent border border-accent/40' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pots
                  </button>
                </div>

                {renderQuickLogModal()}

                {/* TABLET VIEW CONTENT BY TAB */}
                {activeTab === 'home' && (
                  <div className="space-y-4 animate-fade-in">
                    {/* Tablet Quick-log grid */}
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                      <div className="text-[11px] font-mono text-slate-300 mb-2 flex justify-between">
                        <span>QUICK EXPENSE LOG:</span>
                        <span className="text-accent">Enter actual cost</span>
                      </div>
                      <div className="grid grid-cols-6 gap-2">
                        {QUICK_PRESETS.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleOpenLogModal(item)}
                            className="p-1.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.08] text-center cursor-pointer transition-all"
                          >
                            <div className="text-base mb-0.5">{item.icon}</div>
                            <div className="text-[9px] text-slate-300 truncate">{item.label}</div>
                            <div className="text-[8px] font-mono text-slate-400">+ Cost</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Balance & Safe to spend row */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                        <span className="text-[10px] font-mono text-slate-400">BALANCE</span>
                        <div className="text-2xl font-display font-black text-white mt-0.5">₹{balance.toLocaleString()}</div>
                        <div className="text-[9px] font-mono text-slate-400 mt-1">Spent: ₹{spent.toLocaleString()}</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                        <span className="text-[10px] font-mono text-slate-400">SAFE TODAY</span>
                        <div className="text-2xl font-display font-black text-accent mt-0.5">₹{safeToday}</div>
                        <div className="text-[9px] font-mono text-emerald-400 mt-1">out 28 Sep</div>
                      </div>
                    </div>

                    {/* Recent activity in tablet */}
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2">
                        <span>RECENT ACTIVITY</span>
                        <button onClick={() => handleTabChange('transactions')} className="text-accent hover:underline cursor-pointer">
                          View ledger →
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {transactions.slice(0, 3).map((tx) => (
                          <div key={tx.id} className="flex justify-between items-center text-xs p-1.5 rounded bg-white/[0.02]">
                            <span className="text-slate-300 flex items-center gap-1.5">
                              <span>{tx.iconText}</span>
                              <span>{tx.title}</span>
                            </span>
                            <span className="font-mono text-rose-400 font-bold">-₹{tx.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <div className="space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                      <span>Ledger: <strong className="text-rose-400">-₹{spent.toLocaleString()}</strong></span>
                      <button
                        onClick={() => handleOpenLogModal(QUICK_PRESETS[0])}
                        className="px-2.5 py-1 rounded-lg bg-accent/20 text-accent font-semibold cursor-pointer"
                      >
                        + Log Cost
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                      {transactions.map((tx) => (
                        <div key={tx.id} className="p-2 rounded-xl bg-white/[0.03] flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span>{tx.iconText}</span>
                            <div>
                              <div className="text-white font-bold">{tx.title}</div>
                              <div className="text-[9px] font-mono text-slate-400">{tx.date} · {tx.time}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-rose-400 font-bold">-₹{tx.amount}</span>
                            <button
                              onClick={() => handleDeleteTransaction(tx.id)}
                              className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'insights' && (
                  <div className="space-y-3 animate-fade-in">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                        <span className="text-[9px] font-mono text-slate-400 uppercase">Runway Burnout</span>
                        <div className="text-xl font-bold text-white mt-0.5">28 Sep</div>
                        <div className="text-[9px] text-emerald-400 font-mono">Safe pace</div>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                        <span className="text-[9px] font-mono text-slate-400 uppercase">Needs vs Wants</span>
                        <div className="text-xl font-bold text-accent mt-0.5">{needsPercent}% Needs</div>
                        <div className="text-[9px] text-slate-400 font-mono">{wantsPercent}% Wants</div>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-accent/10 border border-accent/25 text-xs text-slate-300">
                      AI Tip: Your daily burn is ₹200/day. You are on track for exams.
                    </div>
                  </div>
                )}

                {activeTab === 'savings' && (
                  <div className="space-y-2.5 animate-fade-in">
                    {pots.map((pot) => {
                      const pct = Math.min(100, Math.round((pot.current / pot.target) * 100))
                      return (
                        <div key={pot.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl">{pot.icon}</span>
                            <div>
                              <div className="text-xs font-bold text-white">{pot.name}</div>
                              <div className="text-[9px] font-mono text-slate-400">
                                ₹{pot.current} / ₹{pot.target} ({pct}%)
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDepositToPot(pot.id, 100)}
                            className="px-2.5 py-1 rounded-lg bg-accent/20 text-accent text-xs font-mono font-bold cursor-pointer hover:bg-accent hover:text-ink-950"
                          >
                            +₹100 Stash
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEWPORT 3: MOBILE VIEWPORT */}
        {/* ------------------------------------------------------------- */}
        {deviceMode === 'mobile' && (
          <div className="w-full max-w-[335px] sm:max-w-sm mx-auto rounded-[2.5rem] sm:rounded-[2.8rem] bg-ink-950 p-2.5 sm:p-3 border-4 border-white/15 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.9)] relative animate-scale-in">
            {/* Phone Bezel Top Status Bar */}
            <div className="px-5 pt-2 pb-2 flex items-center justify-between text-[10px] font-mono text-slate-400 border-b border-white/5">
              <span>9:41</span>
              <div className="w-16 h-3.5 bg-ink-900 rounded-full border border-white/10 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-accent/40" />
              </div>
              <div className="flex items-center gap-1">
                <Wifi className="w-3 h-3" />
                <Battery className="w-3 h-3" />
              </div>
            </div>

            {/* Inner Mobile Screen */}
            <div className="rounded-[2rem] bg-ink-900 p-3.5 space-y-3.5 min-h-[500px] flex flex-col justify-between overflow-hidden relative">
              <div>
                {/* Mobile Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent font-bold text-xs">S</div>
                    <div>
                      <div className="text-xs font-bold text-white">Hey, Alex</div>
                      <div className="text-[9px] font-mono text-slate-400">BITS Pilani · {activeTab}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-mono font-semibold flex items-center gap-0.5">
                      <Flame className="w-3 h-3" /> {streak}d
                    </span>
                    <button onClick={handleReset} className="p-1 rounded bg-white/5 text-slate-400 hover:text-white cursor-pointer">
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {renderQuickLogModal()}

                {/* MOBILE SCREEN BY TAB */}
                {activeTab === 'home' && (
                  <div className="space-y-3 animate-fade-in">
                    {/* Quick-Log for Mobile */}
                    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10">
                      <div className="flex justify-between items-center mb-1.5 text-[10px] font-mono">
                        <span className="text-slate-300 flex items-center gap-1">
                          <Zap className="w-3 h-3 text-accent" /> Quick expense log
                        </span>
                        <span className="text-accent text-[9px]">Tap to enter cost</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {QUICK_PRESETS.slice(0, 6).map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleOpenLogModal(item)}
                            className="p-1.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.08] text-center cursor-pointer transition-all active:scale-95"
                          >
                            <div className="text-sm">{item.icon}</div>
                            <div className="text-[9px] text-slate-300 truncate">{item.label}</div>
                            <div className="text-[8px] font-mono text-slate-400">+ Cost</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Balance Hero Mobile */}
                    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[9px] font-mono uppercase text-slate-400">Balance</span>
                          <div className="text-2xl font-display font-black text-white">₹{balance.toLocaleString()}</div>
                        </div>
                        <div className="text-center px-2 py-1 rounded-lg bg-white/5">
                          <span className="text-[8px] font-mono text-slate-400 block">HABIT</span>
                          <span className="text-xs font-bold text-accent">{streak * 11}</span>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-white/5 flex justify-between text-[9px] font-mono text-slate-400">
                        <span>Safe today: <strong className="text-accent font-mono">₹{safeToday}</strong></span>
                        <span>Spent: <strong className="text-rose-400 font-mono">₹{spent}</strong></span>
                      </div>
                    </div>

                    {/* Mobile Transactions Feed */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-400">
                        <span className="uppercase">Recent Activity</span>
                        <button onClick={() => handleTabChange('transactions')} className="text-accent hover:underline cursor-pointer">
                          View all →
                        </button>
                      </div>
                      {transactions.slice(0, 2).map((tx) => (
                        <div key={tx.id} className="p-2 rounded-lg bg-white/[0.02] flex justify-between items-center text-xs">
                          <span className="text-slate-200 flex items-center gap-1.5 truncate max-w-[130px]">
                            <span>{tx.iconText}</span>
                            <span className="truncate">{tx.title}</span>
                          </span>
                          <span className="font-mono font-bold text-rose-400 text-[11px]">-₹{tx.amount}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <div className="space-y-2.5 animate-fade-in">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-300 text-[11px]">Ledger ({transactions.length})</span>
                      <span className="font-mono text-rose-400 font-bold text-[11px]">-₹{spent.toLocaleString()}</span>
                    </div>
                    <div className="space-y-1.5 max-h-[260px] overflow-y-auto">
                      {transactions.map((tx) => (
                        <div key={tx.id} className="p-2 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span>{tx.iconText}</span>
                            <div>
                              <div className="text-white text-xs font-medium truncate max-w-[120px]">{tx.title}</div>
                              <div className="text-[8px] font-mono text-slate-400">{tx.needVsWant.toUpperCase()} · {tx.date}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-rose-400 font-bold text-xs">-₹{tx.amount}</span>
                            <button
                              onClick={() => handleDeleteTransaction(tx.id)}
                              className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'insights' && (
                  <div className="space-y-3 animate-fade-in">
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                      <span className="text-[9px] font-mono text-slate-400 uppercase">Burnout Date</span>
                      <div className="text-xl font-bold text-white">28 Sep 2026</div>
                      <div className="text-[9px] font-mono text-emerald-400 mt-1">Safe Runway (21d)</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                      <div className="flex justify-between text-[10px] font-mono text-slate-300 mb-1.5">
                        <span>Needs ({needsPercent}%)</span>
                        <span>Wants ({wantsPercent}%)</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-ink-950 overflow-hidden flex">
                        <div className="bg-emerald-500" style={{ width: `${needsPercent}%` }} />
                        <div className="bg-amber-400" style={{ width: `${wantsPercent}%` }} />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'savings' && (
                  <div className="space-y-2 animate-fade-in">
                    <div className="text-[10px] font-mono text-slate-400 uppercase">Active Pots</div>
                    {pots.map((pot) => {
                      const pct = Math.min(100, Math.round((pot.current / pot.target) * 100))
                      return (
                        <div key={pot.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{pot.icon}</span>
                            <div>
                              <div className="text-xs font-bold text-white">{pot.name}</div>
                              <div className="text-[9px] font-mono text-slate-400">₹{pot.current} / ₹{pot.target} ({pct}%)</div>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDepositToPot(pot.id, 50)}
                            className="px-2 py-1 rounded-lg bg-accent/20 text-accent text-[10px] font-mono font-bold cursor-pointer hover:bg-accent hover:text-ink-950"
                          >
                            +₹50
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Bottom 5-Station Dock for Mobile */}
              <div className="pt-2 border-t border-white/10 flex justify-around text-[10px] font-mono text-slate-400">
                <button
                  onClick={() => handleTabChange('home')}
                  className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                    activeTab === 'home' ? 'text-accent font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <House className="w-3.5 h-3.5" />
                  <span>Home</span>
                </button>
                <button
                  onClick={() => handleTabChange('transactions')}
                  className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                    activeTab === 'transactions' ? 'text-accent font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ReceiptText className="w-3.5 h-3.5" />
                  <span>Logs</span>
                </button>
                <button
                  onClick={() => handleOpenLogModal(QUICK_PRESETS[0])}
                  className="p-1 -mt-2.5 rounded-full bg-accent text-ink-950 flex items-center justify-center cursor-pointer shadow-glow active:scale-90"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
                <button
                  onClick={() => handleTabChange('insights')}
                  className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                    activeTab === 'insights' ? 'text-accent font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Stats</span>
                </button>
                <button
                  onClick={() => handleTabChange('savings')}
                  className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                    activeTab === 'savings' ? 'text-accent font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Pots</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="mt-12 text-center">
          <button
            onClick={() => {
              playClickSound()
              onOpenRedirect()
            }}
            className="btn-accent px-8 py-4 rounded-2xl text-xs sm:text-sm font-display inline-flex items-center gap-2.5 cursor-pointer shadow-glow hover:shadow-glow-lg transition-all"
          >
            <Zap className="w-4 h-4 fill-ink-950" />
            <span>Launch Fiscora Web App Now</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  )
}
