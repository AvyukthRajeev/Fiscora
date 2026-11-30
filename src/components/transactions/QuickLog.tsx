import { useState, useRef, useEffect } from 'react'
import { Zap, Check } from 'lucide-react'
import { useStore } from '../../store/useStore'
import { toast } from '../ui/Toast'
import { cx } from '../ui/primitives'
import { CategoryIcon } from '../ui/CategoryIcon'
import { Sheet } from '../ui/Sheet'
import { formatMoney } from '../../utils/money'
import { triggerHaptic } from '../../utils/haptics'

interface QuickLogItem {
  id: string
  label: string
  icon: string
  color: string
  categoryName: string
  subcategory?: string
  needVsWant: 'need' | 'want'
}

const DEFAULT_QUICK_ITEMS: QuickLogItem[] = [
  { id: 'snack', label: 'Snack', icon: 'cookie', color: '#FACC15', categoryName: 'Snacks', subcategory: 'Snack', needVsWant: 'want' },
  { id: 'drink', label: 'Drink', icon: 'coffee', color: '#FBBF24', categoryName: 'Canteen', subcategory: 'Drink', needVsWant: 'want' },
  { id: 'medicine', label: 'Medicine', icon: 'pill', color: '#F87171', categoryName: 'Medical', subcategory: 'Medicine', needVsWant: 'need' },
  { id: 'travel', label: 'Travel', icon: 'bus', color: '#38BDF8', categoryName: 'Travel', subcategory: 'Travel', needVsWant: 'need' },
  { id: 'food', label: 'Food', icon: 'utensils', color: '#FB923C', categoryName: 'Food', subcategory: 'Meal', needVsWant: 'need' },
  { id: 'shopping', label: 'Shopping', icon: 'shopping-bag', color: '#E879F9', categoryName: 'Shopping', subcategory: 'Shopping', needVsWant: 'want' },
]

export function QuickLog({ compact = false }: { compact?: boolean }) {
  const { preferences, categories, addTransaction } = useStore()
  const currency = preferences.currency
  const inputRef = useRef<HTMLInputElement>(null)

  const [activeItem, setActiveItem] = useState<QuickLogItem | null>(null)
  const [amountStr, setAmountStr] = useState('')

  // Automatically focus input when modal opens
  useEffect(() => {
    if (activeItem) {
      setAmountStr('')
      const timer = setTimeout(() => inputRef.current?.focus(), 100)
      return () => clearTimeout(timer)
    }
  }, [activeItem])

  const handleOpenModal = (item: QuickLogItem) => {
    triggerHaptic('light')
    setActiveItem(item)
  }

  const handleCloseModal = () => {
    setActiveItem(null)
    setAmountStr('')
  }

  // Strict numeric input validator (allows digits and at most one decimal point)
  const handleAmountChange = (val: string) => {
    let cleaned = val.replace(/[^0-9.]/g, '')
    const parts = cleaned.split('.')
    if (parts.length > 2) {
      cleaned = `${parts[0]}.${parts.slice(1).join('')}`
    }
    if (parts[1] && parts[1].length > 2) {
      cleaned = `${parts[0]}.${parts[1].slice(0, 2)}`
    }
    setAmountStr(cleaned)
  }

  const parsedAmount = parseFloat(amountStr) || 0
  const isValid = parsedAmount > 0

  const handleLog = () => {
    if (!activeItem || !isValid) return
    triggerHaptic('success')

    const cat =
      categories.find((c) => c.name.toLowerCase() === activeItem.categoryName.toLowerCase()) ??
      categories.find((c) => c.type === 'expense')

    const categoryId = cat?.id ?? ''

    const todayISO = new Date().toISOString().split('T')[0]
    const nowTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

    addTransaction({
      type: 'expense',
      amount: parsedAmount,
      categoryId,
      subcategory: activeItem.subcategory || activeItem.label,
      date: todayISO,
      time: nowTime,
      paymentMode: 'upi',
      needVsWant: activeItem.needVsWant,
      tags: ['quick'],
      recurring: false,
    })

    toast(`Logged ${formatMoney(parsedAmount, currency)} · ${activeItem.label}`, 'success')
    handleCloseModal()
  }

  const handleQuickAddValue = (valToAdd: number) => {
    triggerHaptic('light')
    setAmountStr((prev) => {
      const current = parseFloat(prev) || 0
      return (current + valToAdd).toString()
    })
  }

  return (
    <div className={cx('w-full', compact && 'px-4')}>
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Zap size={14} className="text-amber-300 animate-pulse" />
          <span className="text-2xs font-semibold uppercase tracking-[0.16em] text-slate-400">Quick Log</span>
          <span className="text-2xs text-slate-500">· tap icon to enter cost</span>
        </div>
      </div>

      {/* Grid of icon buttons with NO fixed rates */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {DEFAULT_QUICK_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleOpenModal(item)}
            className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 text-center transition-all duration-200 hover:border-white/[0.18] hover:bg-white/[0.07] active:scale-95 shadow-sm"
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110"
              style={{ background: `${item.color}24`, color: item.color }}
            >
              <CategoryIcon icon={item.icon} size={20} />
            </span>
            <span className="text-xs font-semibold text-slate-200 group-hover:text-white">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      {/* Amount Entry Modal / Sheet */}
      <Sheet
        open={Boolean(activeItem)}
        onClose={handleCloseModal}
        size="sm"
        title={
          activeItem ? (
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: `${activeItem.color}24`, color: activeItem.color }}
              >
                <CategoryIcon icon={activeItem.icon} size={18} />
              </span>
              <div>
                <span className="text-sm font-semibold text-slate-100">{activeItem.label}</span>
                <span className="block text-[11px] font-normal text-slate-400">How much did it cost?</span>
              </div>
            </div>
          ) : null
        }
      >
        {activeItem && (
          <div className="flex flex-col gap-5 py-2">
            {/* Direct numeric input display */}
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <label htmlFor="quick-amount-input" className="text-2xs font-semibold uppercase tracking-wider text-slate-400">
                Enter Amount
              </label>

              <div className="flex items-baseline justify-center gap-1 w-full">
                <span className="font-display text-3xl font-bold text-slate-400">{currency}</span>
                <input
                  id="quick-amount-input"
                  ref={inputRef}
                  type="text"
                  inputMode="decimal"
                  value={amountStr}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && isValid) {
                      e.preventDefault()
                      handleLog()
                    }
                  }}
                  placeholder="0"
                  className="w-full max-w-[200px] bg-transparent text-center font-display text-5xl font-extrabold tracking-tight text-white outline-none placeholder:text-slate-700 tnum"
                />
              </div>

              <span className="text-2xs text-slate-500">Only numbers accepted</span>
            </div>

            {/* Fast increment buttons */}
            <div>
              <span className="mb-2 block text-[11px] font-medium text-slate-400">Quick add:</span>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {[10, 20, 50, 100, 200, 500].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleQuickAddValue(val)}
                    className="flex h-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white active:scale-95"
                  >
                    +{currency}{val}
                  </button>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                className="btn-ghost flex-1 justify-center py-3 text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isValid}
                onClick={handleLog}
                className={cx(
                  'btn-primary flex-1 justify-center py-3 font-semibold shadow-lg transition-all',
                  !isValid && 'opacity-40 cursor-not-allowed',
                )}
              >
                <Check size={16} /> Add to Log
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  )
}
