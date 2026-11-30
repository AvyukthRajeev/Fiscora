import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  endOfMonth,
  format,
  isSameDay,
  isSameMonth,
  isSameWeek,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { enIN } from 'date-fns/locale'

// ---------------------------------------------------------------------------
// Small, opinionated date helpers used across the app.
// All day/month keys are local and stored as plain "YYYY-MM-DD" / "YYYY-MM".
// ---------------------------------------------------------------------------

export const todayISO = (): string => format(new Date(), 'yyyy-MM-dd')

export const nowTime = (): string => format(new Date(), 'HH:mm')

export const monthKey = (date: Date | string = new Date()): string =>
  format(typeof date === 'string' ? parseISO(date) : date, 'yyyy-MM')

export const monthLabel = (key: string): string =>
  format(parseISO(`${key}-01`), 'MMMM yyyy', { locale: enIN })

export const monthShortLabel = (key: string): string =>
  format(parseISO(`${key}-01`), 'MMM', { locale: enIN })

export const dayLabel = (dateIso: string): string => format(parseISO(dateIso), 'd MMM')

export const weekdayShort = (dateIso: string): string =>
  format(parseISO(dateIso), 'EEE', { locale: enIN })

export const relativeDay = (dateIso: string): string => {
  const d = parseISO(dateIso)
  if (isSameDay(d, new Date())) return 'Today'
  if (isSameDay(d, addDays(new Date(), -1))) return 'Yesterday'
  return format(d, 'EEE, d MMM', { locale: enIN })
}

export const startOfMonthISO = (key: string): Date => startOfMonth(parseISO(`${key}-01`))

export const endOfMonthISO = (key: string): Date => endOfMonth(parseISO(`${key}-01`))

export const daysInMonth = (key: string): number => endOfMonth(parseISO(`${key}-01`)).getDate()

/** Date strictly within a calendar month. */
export function inMonth(dateIso: string, key: string): boolean {
  return isSameMonth(parseISO(dateIso), parseISO(`${key}-01`))
}

/** 0-6 days since start of the month key. */
export function dayOfMonthIndex(dateIso: string): number {
  return differenceInCalendarDays(parseISO(dateIso), startOfMonth(parseISO(dateIso)))
}

/** Week index (0-based) within the month. */
export function weekOfMonth(dateIso: string): number {
  return Math.floor(dayOfMonthIndex(dateIso) / 7)
}

/** Monday-indexed weekday number: 0 = Monday … 6 = Sunday. */
export function weekdayIndex(dateIso: string): number {
  const d = parseISO(dateIso)
  return (d.getDay() + 6) % 7
}

/** ISO key for the week containing dateIso, anchored on the configured start day. */
export function weekKey(dateIso: string, weekStartsOn: 0 | 1 = 1): string {
  return format(startOfWeek(parseISO(dateIso), { weekStartsOn }), 'yyyy-MM-dd')
}

export function isToday(dateIso: string): boolean {
  return isSameDay(parseISO(dateIso), new Date())
}

export function isThisWeek(dateIso: string, weekStartsOn: 0 | 1 = 1): boolean {
  return isSameWeek(parseISO(dateIso), new Date(), { weekStartsOn })
}

export const toStartOfDay = (dateIso: string): Date => startOfDay(parseISO(dateIso))

export const toEndOfDay = (dateIso: string): Date => endOfDay(parseISO(dateIso))

/** Human "X days left in the month" string. */
export function daysLeftInMonth(key: string): number {
  return differenceInCalendarDays(endOfMonth(parseISO(`${key}-01`)), new Date())
}

/** Fill every day of a month as date keys. */
export function allMonthDays(key: string): string[] {
  const start = startOfMonth(parseISO(`${key}-01`))
  const days = daysInMonth(key)
  return Array.from({ length: days }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'))
}

/** Fill days-of-week labels for the current month (Mon-Sun). */
export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
