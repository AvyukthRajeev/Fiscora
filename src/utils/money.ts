import { CURRENCIES } from '../types'

// ---------------------------------------------------------------------------
// Money display helpers. Fiscora defaults to Indian numbering (₹) because its
// first audience is campus students, but any symbol is swappable in settings.
// ---------------------------------------------------------------------------

const compactFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 1,
  notation: 'compact',
})

export function formatMoney(
  amount: number,
  currency: string = '₹',
  opts: { compact?: boolean; sign?: boolean } = {},
): string {
  const value = Math.round(amount * 100) / 100
  const abs = Math.abs(value)

  let body: string
  if (opts.compact && abs >= 1000) {
    body = compactFormatter.format(value)
  } else {
    body = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(abs)
  }

  const prefix = value < 0 ? '−' : opts.sign && value > 0 ? '+' : ''
  const symbol = CURRENCIES.includes(currency as (typeof CURRENCIES)[number]) ? currency : '₹'
  return `${prefix}${symbol}${body}`
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(n)
}

export function formatPercent(pct: number, digits = 0): string {
  return `${pct.toFixed(digits)}%`
}

/** Clamp and round for safe arithmetic. */
export function money(n: number): number {
  return Math.round(n * 100) / 100
}

/** Human friendly pace: "₹240 / day". */
export function perDay(amount: number, days: number, currency: string): string {
  const per = days > 0 ? amount / days : 0
  return `${formatMoney(per, currency)}/day`
}
