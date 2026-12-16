import { useState, useMemo } from 'react'
import {
  Users,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Search,
  MessageCircle,
  Sparkles,
  Trash2,
  Edit2,
  X,
  Check,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { Card, cx } from '../components/ui/primitives'
import { formatMoney } from '../utils/money'
import { todayISO } from '../utils/date'
import { triggerHaptic } from '../utils/haptics'
import { sanitizeUpiId } from '../utils/security'
import type { DebtEntry, DebtType } from '../types'

const QUICK_CATEGORIES = [
  { label: 'Auto / Cab', icon: '🚕' },
  { label: 'Food & Drinks', icon: '🍕' },
  { label: 'Chai & Snacks', icon: '☕' },
  { label: 'Groceries', icon: '🛒' },
  { label: 'Tickets / Fest', icon: '🎟️' },
  { label: 'Notes & Prints', icon: '📚' },
  { label: 'Other', icon: '💸' },
]

const QUICK_AMOUNTS = [50, 100, 200, 500, 1000]

// Helper to generate consistent avatar background colors based on name
function nameToColor(name: string): string {
  const colors = [
    'from-emerald-500/25 to-teal-500/10 text-emerald-300 border-emerald-500/30',
    'from-sky-500/25 to-blue-500/10 text-sky-300 border-sky-500/30',
    'from-indigo-500/25 to-purple-500/10 text-indigo-300 border-indigo-500/30',
    'from-amber-500/25 to-orange-500/10 text-amber-300 border-amber-500/30',
    'from-rose-500/25 to-pink-500/10 text-rose-300 border-rose-500/30',
    'from-violet-500/25 to-fuchsia-500/10 text-violet-300 border-violet-500/30',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i)
  return colors[Math.abs(hash) % colors.length]
}

export function Debts() {
  const debts = useStore((s) => s.debts || [])
  const addDebt = useStore((s) => s.addDebt)
  const updateDebt = useStore((s) => s.updateDebt)
  const settleDebt = useStore((s) => s.settleDebt)
  const deleteDebt = useStore((s) => s.deleteDebt)
  const preferences = useStore((s) => s.preferences)
  const cur = preferences.currency

  // UI State
  const [filter, setFilter] = useState<'all' | 'lent' | 'borrowed' | 'settled'>('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [justSettledId, setJustSettledId] = useState<string | null>(null)

  // Form State
  const [type, setType] = useState<DebtType>('lent')
  const [personName, setPersonName] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Food & Drinks')
  const [contactPhone, setContactPhone] = useState('')
  const [upiId, setUpiId] = useState('')
  const [date, setDate] = useState(todayISO())

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 3500)
  }

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalLentPending = 0
    let totalBorrowedPending = 0
    let countLent = 0
    let countBorrowed = 0
    let totalSettled = 0
    let countSettled = 0

    for (const d of debts) {
      if (d.status === 'pending') {
        if (d.type === 'lent') {
          totalLentPending += d.amount
          countLent++
        } else {
          totalBorrowedPending += d.amount
          countBorrowed++
        }
      } else {
        totalSettled += d.settledAmount ?? d.amount
        countSettled++
      }
    }

    const net = totalLentPending - totalBorrowedPending

    return {
      totalLentPending,
      totalBorrowedPending,
      countLent,
      countBorrowed,
      totalSettled,
      countSettled,
      net,
    }
  }, [debts])

  // Unique peer names for quick chips in modal
  const existingNames = useMemo(() => {
    const names = new Set<string>()
    debts.forEach((d) => {
      if (d.personName?.trim()) names.add(d.personName.trim())
    })
    return Array.from(names).slice(0, 6)
  }, [debts])

  // Filtered List
  const filteredDebts = useMemo(() => {
    return debts
      .filter((d) => {
        // Tab filter
        if (filter === 'lent') return d.type === 'lent' && d.status === 'pending'
        if (filter === 'borrowed') return d.type === 'borrowed' && d.status === 'pending'
        if (filter === 'settled') return d.status === 'settled'
        // 'all' tab shows pending first, then settled
        return true
      })
      .filter((d) => {
        if (!search.trim()) return true
        const q = search.toLowerCase()
        return (
          d.personName.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          (d.category && d.category.toLowerCase().includes(q))
        )
      })
      .sort((a, b) => {
        // Pending first
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1
        return b.date.localeCompare(a.date)
      })
  }, [debts, filter, search])

  // Modal handlers
  const handleOpenAdd = (prefillType: DebtType = 'lent') => {
    triggerHaptic('selection')
    setEditingId(null)
    setType(prefillType)
    setPersonName('')
    setAmount('')
    setDescription('')
    setCategory('Food & Drinks')
    setContactPhone('')
    setUpiId('')
    setDate(todayISO())
    setModalOpen(true)
  }

  const handleOpenEdit = (debt: DebtEntry) => {
    triggerHaptic('selection')
    setEditingId(debt.id)
    setType(debt.type)
    setPersonName(debt.personName)
    setAmount(String(debt.amount))
    setDescription(debt.description)
    setCategory(debt.category || 'Other')
    setContactPhone(debt.contactPhone || '')
    setUpiId(debt.upiId || '')
    setDate(debt.date || todayISO())
    setModalOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = parseFloat(amount)
    if (!personName.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      triggerHaptic('warning')
      return
    }

    triggerHaptic('success')

    if (editingId) {
      updateDebt(editingId, {
        type,
        personName: personName.trim(),
        amount: parsedAmount,
        description: description.trim() || category,
        category,
        contactPhone: contactPhone.trim() || undefined,
        upiId: upiId.trim() || undefined,
        date,
      })
      showToast('Debt details updated!')
    } else {
      addDebt({
        type,
        personName: personName.trim(),
        amount: parsedAmount,
        description: description.trim() || category,
        category,
        contactPhone: contactPhone.trim() || undefined,
        upiId: upiId.trim() || undefined,
        date,
        dueDate: null,
      })
      showToast(type === 'lent' ? `Recorded ₹${parsedAmount} owed by ${personName}!` : `Recorded ₹${parsedAmount} you owe ${personName}!`)
    }

    setModalOpen(false)
  }

  const handleSettle = (debt: DebtEntry) => {
    triggerHaptic('success')
    setJustSettledId(debt.id)
    settleDebt(debt.id)
    showToast(`Settled ₹${debt.amount} with ${debt.personName}! 🎉`)
    setTimeout(() => setJustSettledId(null), 2500)
  }

  const handleDelete = (id: string, name: string) => {
    triggerHaptic('medium')
    deleteDebt(id)
    showToast(`Removed entry with ${name}.`)
  }

  // Friendly polite reminder generator
  const handleNudge = (debt: DebtEntry) => {
    triggerHaptic('medium')
    const cleanPhone = debt.contactPhone ? debt.contactPhone.replace(/[^\d]/g, '') : ''
    const msg = `Hey ${debt.personName}! 👋 Just checking in about the ${formatMoney(debt.amount, cur)} for the ${debt.description || 'split'}. Whenever you get a chance, could you please UPI it over?${debt.upiId ? ` My UPI ID is ${debt.upiId}` : ''} Thank you! 🙌`

    if (cleanPhone) {
      const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
      window.open(url, '_blank')
      showToast('Opening WhatsApp with friendly reminder!')
    } else {
      // Copy to clipboard if no phone number
      navigator.clipboard.writeText(msg)
      showToast('Friendly reminder copied to clipboard! Paste it in chat 📋')
    }
  }

  return (
    <div className="space-y-6 pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-accent" />
            Debts & Splits
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Zero-awkwardness peer tracker · Never lose money in friendship limbo
          </p>
        </div>

        <button
          onClick={() => handleOpenAdd('lent')}
          className="btn-primary self-start sm:self-center px-4 py-2.5 text-xs font-display flex items-center gap-2 shadow-glow cursor-pointer"
        >
          <Plus size={16} />
          <span>Add Split / IOU</span>
        </button>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-accent/20 border border-accent/40 text-accent text-xs sm:text-sm font-mono flex items-center justify-between shadow-glow animate-scale-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-accent shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <Sparkles size={14} className="text-accent shrink-0" />
        </div>
      )}

      {/* Net Peer Balance Hero Card */}
      <div
        className={cx(
          'p-5 sm:p-6 rounded-3xl border relative overflow-hidden shadow-card transition-all',
          metrics.net > 0
            ? 'bg-gradient-to-r from-emerald-950/40 via-ink-950 to-teal-950/30 border-emerald-500/30'
            : metrics.net < 0
            ? 'bg-gradient-to-r from-amber-950/40 via-ink-950 to-orange-950/20 border-amber-500/30'
            : 'bg-gradient-to-r from-accent/15 via-ink-950 to-teal-950/20 border-accent/30',
        )}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div
              className={cx(
                'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-lg',
                metrics.net > 0
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : metrics.net < 0
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                  : 'bg-accent/20 text-accent border-accent/30',
              )}
            >
              {metrics.net > 0 ? (
                <ArrowDownLeft className="w-6 h-6" />
              ) : metrics.net < 0 ? (
                <ArrowUpRight className="w-6 h-6" />
              ) : (
                <CheckCircle2 className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={cx(
                    'text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border',
                    metrics.net > 0
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : metrics.net < 0
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-accent/20 text-accent border-accent/30',
                  )}
                >
                  {metrics.net > 0 ? 'NET IN YOUR FAVOR' : metrics.net < 0 ? 'NET YOU OWE' : 'ALL SQUARE'}
                </span>
                <span className="text-slate-400 text-xs font-mono">
                  {metrics.countLent + metrics.countBorrowed} pending IOUs
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight">
                {metrics.net > 0
                  ? `+${formatMoney(metrics.net, cur)}`
                  : metrics.net < 0
                  ? `-${formatMoney(Math.abs(metrics.net), cur)}`
                  : `${formatMoney(0, cur)} Balanced`}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                {metrics.net > 0
                  ? `Friends owe you ${formatMoney(metrics.totalLentPending, cur)} across ${metrics.countLent} splits, while you owe ${formatMoney(metrics.totalBorrowedPending, cur)}.`
                  : metrics.net < 0
                  ? `You owe friends ${formatMoney(metrics.totalBorrowedPending, cur)}, while friends owe you ${formatMoney(metrics.totalLentPending, cur)}.`
                  : 'You are completely even with everyone! No outstanding debts or splits.'}
              </p>
            </div>
          </div>

          {/* Quick Stats Column */}
          <div className="grid grid-cols-3 md:flex md:flex-col gap-2 md:gap-1.5 border-t md:border-t-0 border-white/10 pt-3 md:pt-0 shrink-0 text-center md:text-right">
            <div>
              <div className="text-[10px] font-mono text-emerald-400">THEY OWE YOU</div>
              <div className="font-display text-sm sm:text-base font-bold text-white tnum">
                {formatMoney(metrics.totalLentPending, cur)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-amber-400">YOU OWE</div>
              <div className="font-display text-sm sm:text-base font-bold text-white tnum">
                {formatMoney(metrics.totalBorrowedPending, cur)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono text-slate-400">SETTLED</div>
              <div className="font-display text-sm sm:text-base font-bold text-slate-300 tnum">
                {formatMoney(metrics.totalSettled, cur)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Filter Segmented Control */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-ink-950 border border-white/10 overflow-x-auto">
          <button
            onClick={() => setFilter('all')}
            className={cx(
              'px-3 py-1.5 rounded-xl text-xs font-mono transition-all shrink-0 cursor-pointer',
              filter === 'all'
                ? 'bg-white/15 text-white font-bold shadow-sm'
                : 'text-slate-400 hover:text-white',
            )}
          >
            All ({debts.length})
          </button>
          <button
            onClick={() => setFilter('lent')}
            className={cx(
              'px-3 py-1.5 rounded-xl text-xs font-mono transition-all shrink-0 cursor-pointer flex items-center gap-1.5',
              filter === 'lent'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-emerald-300',
            )}
          >
            <ArrowDownLeft size={12} className="text-emerald-400" />
            Owed to Me ({metrics.countLent})
          </button>
          <button
            onClick={() => setFilter('borrowed')}
            className={cx(
              'px-3 py-1.5 rounded-xl text-xs font-mono transition-all shrink-0 cursor-pointer flex items-center gap-1.5',
              filter === 'borrowed'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold'
                : 'text-slate-400 hover:text-amber-300',
            )}
          >
            <ArrowUpRight size={12} className="text-amber-400" />
            I Owe ({metrics.countBorrowed})
          </button>
          <button
            onClick={() => setFilter('settled')}
            className={cx(
              'px-3 py-1.5 rounded-xl text-xs font-mono transition-all shrink-0 cursor-pointer flex items-center gap-1.5',
              filter === 'settled'
                ? 'bg-white/15 text-slate-200 font-bold'
                : 'text-slate-400 hover:text-white',
            )}
          >
            <CheckCircle2 size={12} className="text-slate-400" />
            Settled ({metrics.countSettled})
          </button>
        </div>

        {/* Search Box */}
        <div className="relative sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friend or expense..."
            className="w-full bg-ink-950 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Debts List */}
      <div className="space-y-3">
        {filteredDebts.length === 0 ? (
          <Card className="p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-accent mx-auto">
              <Users size={24} />
            </div>
            <h3 className="font-display text-base sm:text-lg font-bold text-white">
              {search
                ? 'No matching splits found'
                : filter === 'lent'
                ? 'Nobody owes you money right now'
                : filter === 'borrowed'
                ? 'You don’t owe anyone money right now'
                : filter === 'settled'
                ? 'No settled history yet'
                : 'No active debts or splits'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {search
                ? 'Try searching with a different name or description.'
                : 'Tap below to record an auto ride, restaurant bill, or quick loan with a friend.'}
            </p>
            <button
              onClick={() => handleOpenAdd('lent')}
              className="btn-primary px-4 py-2 text-xs font-display inline-flex items-center gap-2 mt-2 cursor-pointer shadow-glow"
            >
              <Plus size={14} /> Add First Split
            </button>
          </Card>
        ) : (
          filteredDebts.map((debt) => {
            const isLent = debt.type === 'lent'
            const isSettled = debt.status === 'settled'
            const isJustSettled = justSettledId === debt.id
            const colorClasses = nameToColor(debt.personName)

            return (
              <div
                key={debt.id}
                className={cx(
                  'p-4 sm:p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden',
                  isSettled
                    ? 'bg-ink-950/60 border-white/5 opacity-70'
                    : isLent
                    ? 'bg-gradient-to-r from-emerald-950/20 via-ink-950/90 to-ink-950 border-emerald-500/20 hover:border-emerald-500/40 shadow-sm'
                    : 'bg-gradient-to-r from-amber-950/20 via-ink-950/90 to-ink-950 border-amber-500/20 hover:border-amber-500/40 shadow-sm',
                  isJustSettled && 'ring-2 ring-emerald-400 animate-pulse',
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Friend Info & Details */}
                  <div className="flex items-start gap-3.5">
                    {/* Avatar Initials */}
                    <div
                      className={cx(
                        'w-11 h-11 rounded-2xl bg-gradient-to-br flex items-center justify-center font-display font-black text-sm border shrink-0',
                        colorClasses,
                      )}
                    >
                      {debt.personName
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase() || 'P'}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-display font-bold text-sm sm:text-base text-white tracking-tight truncate">
                          {debt.personName}
                        </h4>

                        {/* Direction Badge */}
                        <span
                          className={cx(
                            'text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border flex items-center gap-1',
                            isSettled
                              ? 'bg-white/10 text-slate-400 border-white/10'
                              : isLent
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30',
                          )}
                        >
                          {isSettled ? (
                            <>
                              <CheckCircle2 size={10} className="text-emerald-400" /> Settled
                            </>
                          ) : isLent ? (
                            <>
                              <ArrowDownLeft size={10} /> Owed to you
                            </>
                          ) : (
                            <>
                              <ArrowUpRight size={10} /> You owe
                            </>
                          )}
                        </span>

                        {debt.category && (
                          <span className="text-[10px] font-mono text-slate-400 bg-white/[0.04] px-2 py-0.5 rounded-md border border-white/5">
                            {debt.category}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 truncate">
                        {debt.description}
                      </p>

                      <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500">
                        <span>{debt.date}</span>
                        {debt.contactPhone && (
                          <span>· 📞 {debt.contactPhone}</span>
                        )}
                        {debt.upiId && (
                          <span>· ⚡ {debt.upiId}</span>
                        )}
                        {debt.settledAt && (
                          <span className="text-emerald-400/80">
                            · Settled {new Date(debt.settledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount & Interactive Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5 shrink-0">
                    <div className="text-left sm:text-right">
                      <div
                        className={cx(
                          'font-display text-lg sm:text-xl font-black tnum',
                          isSettled
                            ? 'text-slate-400 line-through'
                            : isLent
                            ? 'text-emerald-400'
                            : 'text-amber-400',
                        )}
                      >
                        {isLent ? '+' : '-'}{formatMoney(debt.amount, cur)}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {isSettled ? 'Paid in full' : isLent ? 'Waiting for return' : 'Pending repayment'}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1.5">
                      {!isSettled && (
                        <>
                          {/* Settle Button */}
                          <button
                            onClick={() => handleSettle(debt)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm active:scale-95"
                            title="Mark as paid & settled"
                          >
                            <Check size={12} />
                            <span>Settle</span>
                          </button>

                          {/* Friendly Nudge on WhatsApp (for Lent) */}
                          {isLent && (
                            <button
                              onClick={() => handleNudge(debt)}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 text-xs font-mono flex items-center gap-1 transition-all cursor-pointer"
                              title="Send friendly polite reminder on WhatsApp"
                            >
                              <MessageCircle size={13} />
                              <span className="hidden sm:inline">Nudge</span>
                            </button>
                          )}

                          {/* UPI Quick Pay Link (for Borrowed) */}
                          {!isLent && sanitizeUpiId(debt.upiId) && debt.amount > 0 && (
                            <a
                              href={`upi://pay?pa=${encodeURIComponent(sanitizeUpiId(debt.upiId))}&pn=${encodeURIComponent(debt.personName)}&am=${debt.amount}&cu=INR`}
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-xl bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent text-xs font-mono flex items-center gap-1 transition-all cursor-pointer"
                              title="Pay via UPI app on phone"
                            >
                              <Zap size={13} />
                              <span className="hidden sm:inline">Pay UPI</span>
                            </a>
                          )}
                        </>
                      )}

                      {/* Edit Button */}
                      <button
                        onClick={() => handleOpenEdit(debt)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                        title="Edit entry"
                      >
                        <Edit2 size={13} />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDelete(debt.id, debt.personName)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-950/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-ink-900 border border-white/15 p-6 shadow-2xl space-y-5 animate-scale-in">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-accent" />
                <span>{editingId ? 'Edit Split / IOU' : 'Record New Split / IOU'}</span>
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-ink-950 border border-white/10">
                <button
                  type="button"
                  onClick={() => setType('lent')}
                  className={cx(
                    'py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer',
                    type === 'lent'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <ArrowDownLeft size={14} className="text-emerald-400" />
                  <span>Someone owes me (I paid)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType('borrowed')}
                  className={cx(
                    'py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer',
                    type === 'borrowed'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <ArrowUpRight size={14} className="text-amber-400" />
                  <span>I owe someone (They paid)</span>
                </button>
              </div>

              {/* Friend's Name Input */}
              <div className="space-y-1.5">
                <label className="text-2xs font-mono uppercase text-slate-400">
                  Friend's Name *
                </label>
                <input
                  type="text"
                  required
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="e.g. Rohan, Ananya, Kabir"
                  className="w-full bg-ink-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-accent focus:outline-none"
                />

                {/* Quick Friend Chips */}
                {existingNames.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[10px] font-mono text-slate-500">Recent:</span>
                    {existingNames.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setPersonName(name)}
                        className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-[10px] font-mono text-slate-300 cursor-pointer border border-white/5"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Amount Input */}
              <div className="space-y-1.5">
                <label className="text-2xs font-mono uppercase text-slate-400">
                  Amount ({cur}) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-lg text-slate-400 font-bold">
                    {cur}
                  </span>
                  <input
                    type="number"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="w-full bg-ink-950 border border-white/10 rounded-xl pl-8 pr-3.5 py-2.5 font-display text-lg font-bold text-white placeholder:text-slate-600 focus:border-accent focus:outline-none tnum"
                  />
                </div>

                {/* Quick Amount Chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmount(String(amt))}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono text-slate-300 cursor-pointer border border-white/5"
                    >
                      +{cur}{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category & Reason Description */}
              <div className="space-y-1.5">
                <label className="text-2xs font-mono uppercase text-slate-400">
                  Category & Reason
                </label>
                <div className="flex items-center gap-1.5 flex-wrap mb-2">
                  {QUICK_CATEGORIES.map((cat) => (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => {
                        setCategory(cat.label)
                        if (!description) setDescription(cat.label)
                      }}
                      className={cx(
                        'px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer border',
                        category === cat.label
                          ? 'bg-accent/20 border-accent text-accent font-bold'
                          : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10',
                      )}
                    >
                      {cat.icon} {cat.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Uber from metro, Zomato pizza split, lab printouts"
                  className="w-full bg-ink-950 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-600 focus:border-accent focus:outline-none"
                />
              </div>

              {/* Optional Phone & UPI (Collapsible or 2 columns) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-2xs font-mono uppercase text-slate-500">
                    Phone (for WhatsApp Nudge)
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-ink-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-2xs font-mono uppercase text-slate-500">
                    UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="friend@upi"
                    className="w-full bg-ink-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {/* Date */}
              <div className="space-y-1">
                <label className="text-2xs font-mono uppercase text-slate-500">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-ink-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-5 py-2.5 rounded-xl text-xs font-display flex items-center gap-2 shadow-glow cursor-pointer"
                >
                  <Check size={14} />
                  <span>{editingId ? 'Update Split' : 'Save Split'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function Zap({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  )
}
