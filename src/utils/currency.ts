// ---------------------------------------------------------------------------
// Currency utilities — symbol ↔ ISO code mapping + live exchange rate fetch.
// Uses open.er-api.com (free, no API key, ~1500 req/month limit).
// ---------------------------------------------------------------------------

/** Map Fiscora currency symbols → ISO 4217 codes used by the exchange-rate API. */
export const SYMBOL_TO_ISO: Record<string, string> = {
  '₹': 'INR',
  '$': 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  '₦': 'NGN',
  '₨': 'PKR',
  'AED': 'AED',
}

/** Reverse map — ISO → symbol. */
export const ISO_TO_SYMBOL: Record<string, string> = Object.fromEntries(
  Object.entries(SYMBOL_TO_ISO).map(([sym, iso]) => [iso, sym]),
)

/**
 * Fetch the live exchange rate between two currency symbols (e.g. '₹' → '$').
 * Returns the multiplier: `amount * rate` gives the converted value.
 * Throws if the fetch fails or a currency is unsupported.
 */
export async function fetchExchangeRate(fromSymbol: string, toSymbol: string): Promise<number> {
  if (fromSymbol === toSymbol) return 1

  const fromISO = SYMBOL_TO_ISO[fromSymbol]
  const toISO = SYMBOL_TO_ISO[toSymbol]

  if (!fromISO) throw new Error(`Unsupported currency: ${fromSymbol}`)
  if (!toISO) throw new Error(`Unsupported currency: ${toSymbol}`)

  const url = `https://open.er-api.com/v6/latest/${fromISO}`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`Exchange rate API error: ${res.status}`)

  const data = await res.json()
  if (data.result !== 'success') throw new Error('Exchange rate API returned an error')

  const rate = data.rates?.[toISO]
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0 || rate > 100000) {
    throw new Error(`Invalid exchange rate for ${toISO}`)
  }

  return rate
}

/** Round a monetary amount to at most 2 decimal places. */
export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100
}
