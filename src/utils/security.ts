import type { AppData } from '../types'
import { money } from './money'

// ---------------------------------------------------------------------------
// Input sanitization, anti-tamper bounds, and mass-assignment protection.
// ---------------------------------------------------------------------------

export const MAX_MONETARY_AMOUNT = 1_000_000_000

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

/** Strip any unexpected/injected fields (e.g. role, isAdmin) from remote or localStorage payloads. */
export function pickAllowedAppData(raw: unknown): Partial<AppData> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const src = raw as Record<string, unknown>
  const out: Partial<AppData> = {}
  for (const key of ALLOWED_APP_DATA_KEYS) {
    if (key in src) {
      ;(out as Record<string, unknown>)[key] = src[key]
    }
  }
  return out
}
