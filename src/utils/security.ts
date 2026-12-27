import type { AppData } from '../types'
import { CURRENCIES } from '../types'
import { money } from './money'

// ---------------------------------------------------------------------------
// Input sanitization, anti-tamper bounds, and mass-assignment protection.
// ---------------------------------------------------------------------------

export const MAX_MONETARY_AMOUNT = 1_000_000_000

const VALID_CURRENCIES = new Set<string>(CURRENCIES)
const VALID_ACCENTS = new Set(['emerald', 'mint', 'sky', 'violet', 'rose', 'amber'])

/** Returns a finite positive monetary amount capped at MAX_MONETARY_AMOUNT, or 0 if invalid. */
export function sanitizePositiveAmount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return money(Math.min(n, MAX_MONETARY_AMOUNT))
}

/** Returns a finite non-negative monetary amount capped at MAX_MONETARY_AMOUNT. */
export function sanitizeNonNegativeAmount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < 0) return 0
  return money(Math.min(n, MAX_MONETARY_AMOUNT))
}

/** Strips control characters and angle brackets, trims, and caps length to prevent XSS/injection. */
export function sanitizeText(value: unknown, maxLen = 160): string {
  if (typeof value !== 'string') return ''
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen)
}

/** Validates a CSS hex color (#RGB to #RRGGBBAA) to prevent CSS style injection. */
export function sanitizeHexColor(value: unknown, fallback = '#10B981'): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback
}

/** Validates a YYYY-MM-DD date string so malformed dates cannot crash date-fns. */
export function sanitizeDateISO(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return fallback
  const d = new Date(`${trimmed}T00:00:00`)
  return Number.isNaN(d.getTime()) ? fallback : trimmed
}

/** Validates a UPI VPA (e.g. name@bank) and returns it trimmed, or empty string if invalid. */
export function sanitizeUpiId(value: unknown): string {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(trimmed) ? trimmed : ''
}

/** Sanitizes a phone number to digits (with optional leading +) between 7 and 15 digits. */
export function sanitizePhone(value: unknown): string {
  if (typeof value !== 'string') return ''
  const cleaned = value.trim().replace(/[^\d+]/g, '')
  const digits = cleaned.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return ''
  return cleaned.startsWith('+') ? `+${digits}` : digits
}

const ALLOWED_APP_DATA_KEYS: (keyof AppData)[] = [
  'version',
  'profile',
  'incomeSources',
  'transactions',
  'categories',
  'budgets',
  'goals',
  'savings',
  'debts',
  'preferences',
  'insights',
  'dismissedInsightIds',
  'onboardingCompletedAt',
]

/** Strip any unexpected/injected fields (e.g. role, isAdmin, __proto__) from remote or localStorage payloads. */
export function pickAllowedAppData(raw: unknown): Partial<AppData> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const src = raw as Record<string, unknown>
  const out: Partial<AppData> = {}
  for (const key of ALLOWED_APP_DATA_KEYS) {
    if (Object.prototype.hasOwnProperty.call(src, key) && key !== '__proto__' as string) {
      ;(out as Record<string, unknown>)[key] = src[key]
    }
  }
  return out
}

/** Deep-sanitize an untrusted AppData payload (from localStorage, BroadcastChannel, or Firestore). */
export function sanitizeAppData(raw: unknown, fallbackDate: string): Partial<AppData> {
  const picked = pickAllowedAppData(raw)

  if (picked.profile && typeof picked.profile === 'object') {
    picked.profile = {
      ...picked.profile,
      name: sanitizeText(picked.profile.name, 60) || 'Friend',
      campus: picked.profile.campus ? sanitizeText(picked.profile.campus, 80) || null : null,
      monthlyIncome: sanitizeNonNegativeAmount(picked.profile.monthlyIncome),
      expectedFixedExpenses: sanitizeNonNegativeAmount(picked.profile.expectedFixedExpenses),
      savingsGoalMonthly: sanitizeNonNegativeAmount(picked.profile.savingsGoalMonthly),
    }
  }

  if (picked.preferences && typeof picked.preferences === 'object') {
    picked.preferences = {
      ...picked.preferences,
      currency: VALID_CURRENCIES.has(picked.preferences.currency) ? picked.preferences.currency : '₹',
      accentId: VALID_ACCENTS.has(picked.preferences.accentId) ? picked.preferences.accentId : 'emerald',
    }
  }

  if (Array.isArray(picked.categories)) {
    picked.categories = picked.categories
      .filter((c) => c && typeof c === 'object')
      .map((c) => ({
        ...c,
        name: sanitizeText(c.name, 40) || 'Category',
        color: sanitizeHexColor(c.color),
      }))
  }

  if (Array.isArray(picked.transactions)) {
    picked.transactions = picked.transactions
      .filter((t) => t && typeof t === 'object' && sanitizePositiveAmount(t.amount) > 0)
      .map((t) => ({
        ...t,
        amount: sanitizePositiveAmount(t.amount),
        date: sanitizeDateISO(t.date, fallbackDate),
        note: t.note ? sanitizeText(t.note, 200) : undefined,
        merchant: t.merchant ? sanitizeText(t.merchant, 80) : undefined,
        subcategory: t.subcategory ? sanitizeText(t.subcategory, 60) : undefined,
      }))
  }

  if (Array.isArray(picked.goals)) {
    picked.goals = picked.goals
      .filter((g) => g && typeof g === 'object' && sanitizePositiveAmount(g.target) > 0)
      .map((g) => ({
        ...g,
        name: sanitizeText(g.name, 80) || 'Goal',
        target: sanitizePositiveAmount(g.target),
        color: sanitizeHexColor(g.color),
        deadline: g.deadline ? sanitizeDateISO(g.deadline, fallbackDate) : undefined,
        contributions: Array.isArray(g.contributions)
          ? g.contributions
              .filter((c) => c && typeof c === 'object' && sanitizePositiveAmount(c.amount) > 0)
              .map((c) => ({
                ...c,
                amount: sanitizePositiveAmount(c.amount),
                date: sanitizeDateISO(c.date, fallbackDate),
              }))
          : [],
      }))
  }

  if (Array.isArray(picked.debts)) {
    picked.debts = picked.debts
      .filter((d) => d && typeof d === 'object' && sanitizePositiveAmount(d.amount) > 0)
      .map((d) => ({
        ...d,
        personName: sanitizeText(d.personName, 80) || 'Friend',
        description: sanitizeText(d.description, 160),
        category: sanitizeText(d.category, 60) || 'Other',
        amount: sanitizePositiveAmount(d.amount),
        date: sanitizeDateISO(d.date, fallbackDate),
        upiId: d.upiId ? sanitizeUpiId(d.upiId) || undefined : undefined,
        contactPhone: d.contactPhone ? sanitizePhone(d.contactPhone) || undefined : undefined,
      }))
  }

  if (Array.isArray(picked.savings)) {
    picked.savings = picked.savings
      .filter((s) => s && typeof s === 'object' && sanitizePositiveAmount(s.amount) > 0)
      .map((s) => ({
        ...s,
        amount: sanitizePositiveAmount(s.amount),
        date: sanitizeDateISO(s.date, fallbackDate),
        note: s.note ? sanitizeText(s.note, 160) : undefined,
      }))
  }

  if (Array.isArray(picked.budgets)) {
    picked.budgets = picked.budgets
      .filter((b) => b && typeof b === 'object')
      .map((b) => ({
        ...b,
        amount: sanitizeNonNegativeAmount(b.amount),
      }))
  }

  return picked
}
