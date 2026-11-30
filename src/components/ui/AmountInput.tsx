import { useEffect, useRef, useState } from 'react'
import { Delete, Pencil } from 'lucide-react'
import { cx } from './primitives'
import { formatMoney } from '../../utils/money'
import { triggerHaptic } from '../../utils/haptics'

// ---------------------------------------------------------------------------
// Amount input with a custom numeric keypad — the fastest way to log money on
// mobile. Plain text-field fallback is included for desktop / accessibility.
// ---------------------------------------------------------------------------

export function AmountInput({
  value,
  onChange,
  currency,
  autofocus,
  compact,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  currency: string
  autofocus?: boolean
  compact?: boolean
  disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [focused, setFocused] = useState(false)
  const parsed = parseFloat(value) || 0

  const press = (k: string) => {
    if (disabled) return
    triggerHaptic(k === 'back' ? 'medium' : 'light')

    if (k === 'back') {
      onChange(value.slice(0, -1))
      return
    }
    if (value.length >= 9) return
    if (k === '.') {
      if (value.includes('.')) return
      onChange(value === '' ? '0.' : value + '.')
      return
    }
    // limit to 2 decimals
    if (value.includes('.')) {
      const decimals = value.split('.')[1] ?? ''
      if (decimals.length >= 2) return
    }
    onChange((value === '0' ? '' : value) + k)
  }

  const addIncrement = (inc: number) => {
    if (disabled) return
    triggerHaptic('light')
    const current = parseFloat(value) || 0
    onChange(String(Math.round((current + inc) * 100) / 100))
  }

  useEffect(() => {
    // Only autofocus virtual keyboard on larger screens to avoid mobile collision
    if (autofocus && !compact && window.innerWidth >= 768) {
      inputRef.current?.focus()
    }
  }, [autofocus, compact])

  if (!compact) {
    return (
      <div className={cx('flex flex-col items-center gap-1.5 w-full')}>
        <div className="flex w-full items-baseline justify-center gap-1.5">
          <span className="font-display text-2xl sm:text-3xl font-semibold text-slate-500">{currency}</span>
          <input
            ref={inputRef}
            inputMode="none" // Prevent software keyboard popup over custom keypad on mobile
            value={value}
            disabled={disabled}
            onClick={() => {
              // On desktop/tablet, allow typing if wanted
              if (window.innerWidth >= 768) {
                inputRef.current?.focus()
              }
            }}
            onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="0"
            className={cx(
              'w-full max-w-[260px] sm:max-w-xs bg-transparent text-center font-display text-5xl sm:text-6xl font-bold tracking-tight outline-none placeholder:text-slate-700 tnum cursor-default sm:cursor-text',
              focused ? 'text-slate-50' : 'text-slate-100',
              disabled && 'opacity-40',
            )}
            aria-label="Amount"
          />
        </div>
        <span className="text-2xs text-slate-400 tnum">
          {parsed > 0 ? formatMoney(parsed, currency) : 'Tap digits or quick chips below'}
        </span>

        {/* Quick increment chips for speed-logging on mobile */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-2 mb-1">
          {[50, 100, 500, 1000].map((inc) => (
            <button
              key={inc}
              type="button"
              disabled={disabled}
              onClick={() => addIncrement(inc)}
              className="rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-300 transition-all hover:border-accent/40 hover:text-accent active:scale-95 active:bg-white/[0.08]"
            >
              +{currency}{inc}
            </button>
          ))}
        </div>

        {/* Custom 3x4 numeric keypad */}
        <div className="mt-2 grid w-full max-w-[320px] grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map((k) => (
            <button
              key={k}
              type="button"
              disabled={disabled}
              onClick={() => press(k)}
              className={cx(
                'flex h-13 sm:h-14 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.035] text-lg font-semibold text-slate-200 transition-all duration-100 active:scale-95 active:bg-accent/20 active:border-accent/40',
                k === 'back' && 'text-slate-400 active:bg-rose-500/20 active:text-rose-300',
                k === '.' && 'text-slate-400',
              )}
            >
              {k === 'back' ? <Delete size={20} /> : k}
            </button>
          ))}
        </div>
      </div>
    )
  }

  // Compact inline mode (used inside forms)
  return (
    <div className="relative">
      <Pencil size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
        placeholder="0"
        className="input pl-9 font-display text-base font-semibold tnum"
        aria-label="Amount"
      />
    </div>
  )
}
