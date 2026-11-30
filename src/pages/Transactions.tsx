import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import { Card, Pill, cx } from '../components/ui/primitives'
import { Sheet } from '../components/ui/Sheet'
import { TransactionItem } from '../components/transactions/TransactionItem'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { toast } from '../components/ui/Toast'
import type { MoodTag, NeedVsWant, PaymentMode, Transaction } from '../types'
import { MOODS, NEED_VS_WANT, PAYMENT_MODES } from '../types'
import { formatMoney } from '../utils/money'

// ---------------------------------------------------------------------------
// Transactions — searchable, filterable ledger with a detail/edit sheet.
// ---------------------------------------------------------------------------

interface Filters {
  q: string
  categoryId: string | null
  type: 'all' | 'expense' | 'income'
  paymentMode: PaymentMode | null
  needVsWant: NeedVsWant | 'all'
  mood: MoodTag | null
  recurringOnly: boolean
  min: string
  max: string
}

const initialFilters: Filters = {
  q: '',
  categoryId: null,
  type: 'all',
  paymentMode: null,
  needVsWant: 'all',
  mood: null,
  recurringOnly: false,
  min: '',
  max: '',
}

export function Transactions() {
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const preferences = useStore((s) => s.preferences)
  const { deleteTransaction, updateTransaction } = useStore()

  const [filters, setFilters] = useState<Filters>(initialFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()

  const focused = transactions.find((t) => t.id === focusedId)

  // support ?focus=id deep links
  useEffect(() => {
    const f = params.get('focus')
    if (f) setFocusedId(f)
  }, [params])

  const activeFilterCount =
    (filters.categoryId ? 1 : 0) +
    (filters.type !== 'all' ? 1 : 0) +
    (filters.paymentMode ? 1 : 0) +
    (filters.needVsWant !== 'all' ? 1 : 0) +
    (filters.mood ? 1 : 0) +
    (filters.recurringOnly ? 1 : 0) +
    (filters.min || filters.max ? 1 : 0)

  const filtered = useMemo(() => {
    let list = transactions
    const f = filters
    if (f.q) {
      const q = f.q.toLowerCase()
      list = list.filter((t) => {
        const cat = categories.find((c) => c.id === t.categoryId)
        return (
          t.note?.toLowerCase().includes(q) ||
          t.merchant?.toLowerCase().includes(q) ||
          cat?.name.toLowerCase().includes(q) ||
          (t.subcategory ?? '').toLowerCase().includes(q)
        )
      })
    }
    if (f.categoryId) list = list.filter((t) => t.categoryId === f.categoryId)
    if (f.type !== 'all') list = list.filter((t) => t.type === f.type)
    if (f.paymentMode) list = list.filter((t) => t.paymentMode === f.paymentMode)
    if (f.needVsWant !== 'all') list = list.filter((t) => t.needVsWant === f.needVsWant)
    if (f.mood) list = list.filter((t) => t.mood === f.mood)
    if (f.recurringOnly) list = list.filter((t) => t.recurring)
    if (f.min) list = list.filter((t) => t.amount >= parseFloat(f.min))
    if (f.max) list = list.filter((t) => t.amount <= parseFloat(f.max))
    return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
  }, [transactions, filters, categories])

  // group by date
  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>()
    for (const t of filtered) {
      const arr = map.get(t.date) ?? []
      arr.push(t)
      map.set(t.date, arr)
    }
    return [...map.entries()]
  }, [filtered])

  const spentTotal = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const incomeTotal = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const cur = preferences.currency

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Transactions</h1>
        <p className="mt-0.5 text-sm text-slate-500">Search, filter and understand every entry.</p>
      </div>

      {/* Search + filter */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            placeholder="Search note, merchant, category…"
            className="input pl-9"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters(true)}
          className={cx(
            'relative inline-flex h-[42px] items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors',
            activeFilterCount > 0
              ? 'border-accent/40 bg-accent/10 text-accent'
              : 'border-white/[0.07] text-slate-400 hover:text-slate-200 glass',
          )}
        >
          <SlidersHorizontal size={16} />
          <span className="hidden sm:inline">Filter</span>
          {activeFilterCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-2xs font-bold text-ink-950">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active filter chips */}
      {(filters.categoryId || filters.q || activeFilterCount > 0) && (
        <div className="flex flex-wrap gap-2">
          {filters.q && (
            <ActiveChip label={`“${filters.q}”`} onClear={() => setFilters((f) => ({ ...f, q: '' }))} />
          )}
          {filters.categoryId && (
            <ActiveChip
              label={categories.find((c) => c.id === filters.categoryId)?.name ?? ''}
              onClear={() => setFilters((f) => ({ ...f, categoryId: null }))}
            />
          )}
          {filters.type !== 'all' && (
            <ActiveChip label={filters.type} onClear={() => setFilters((f) => ({ ...f, type: 'all' }))} />
          )}
          {filters.paymentMode && (
            <ActiveChip
              label={PAYMENT_MODES.find((m) => m.id === filters.paymentMode)?.label ?? ''}
              onClear={() => setFilters((f) => ({ ...f, paymentMode: null }))}
            />
          )}
          {filters.needVsWant !== 'all' && (
            <ActiveChip
              label={filters.needVsWant as string}
              onClear={() => setFilters((f) => ({ ...f, needVsWant: 'all' }))}
            />
          )}
          {filters.recurringOnly && (
            <ActiveChip label="recurring" onClear={() => setFilters((f) => ({ ...f, recurringOnly: false }))} />
          )}
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => setFilters(initialFilters)}
              className="chip border-white/[0.08] bg-white/[0.04] text-slate-400 hover:text-slate-200"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Summary line */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-white/[0.05] px-4 py-2.5 glass">
          <span className="text-xs text-slate-500">{filtered.length} entries</span>
          <div className="flex items-center gap-3 text-xs">
            {incomeTotal > 0 && <span className="font-semibold text-emerald-400 tnum">+{formatMoney(incomeTotal, cur)}</span>}
            {spentTotal > 0 && <span className="font-semibold text-slate-200 tnum">−{formatMoney(spentTotal, cur)}</span>}
          </div>
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Search size={22} />}
            title={filters.q || activeFilterCount > 0 ? 'Nothing matches' : 'No transactions yet'}
            message={
              filters.q || activeFilterCount > 0
                ? 'Try clearing a filter or searching for something else.'
                : 'Add your first expense to start your money story.'
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col">
          {groups.map(([date, txs]) => (
            <div key={date} className="mb-1">
              <div className="flex items-center gap-2 px-1 py-2">
                <span className="text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                <div className="h-px flex-1 bg-white/[0.05]" />
                <span className="text-2xs text-slate-600 tnum">
                  {formatMoney(txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0), cur)}
                </span>
              </div>
              <Card className="divide-y divide-white/[0.04] px-2 py-1">
                {txs.map((t) => (
                  <TransactionItem
                    key={t.id}
                    transaction={t}
                    category={categories.find((c) => c.id === t.categoryId)}
                    currency={cur}
                    onClick={() => setFocusedId(t.id)}
                  />
                ))}
              </Card>
            </div>
          ))}
        </div>
      )}

      {/* Detail / edit sheet */}
      <Sheet
        open={Boolean(focused)}
        onClose={() => {
          setFocusedId(null)
          setParams({}, { replace: true })
        }}
        title="Transaction"
      >
        {focused ? (
          <TransactionDetail
            transaction={focused}
            currency={cur}
            onSave={(patch) => {
              updateTransaction(focused.id, patch)
              toast('Transaction updated')
              setFocusedId(null)
            }}
            onDelete={() => {
              deleteTransaction(focused.id)
              toast('Deleted', 'info')
              setFocusedId(null)
            }}
          />
        ) : null}
      </Sheet>

      {/* Filter sheet */}
      <FilterSheet
        open={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onChange={setFilters}
        categories={categories}
      />
    </div>
  )
}

function ActiveChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="chip border border-accent/25 bg-accent/10 text-accent">
      {label}
      <button type="button" onClick={onClear} aria-label={`Remove ${label}`} className="ml-0.5 hover:text-slate-100">
        <X size={11} />
      </button>
    </span>
  )
}

function TransactionDetail({
  transaction,
  currency,
  onSave,
  onDelete,
}: {
  transaction: Transaction
  currency: string
  onSave: (patch: Partial<Transaction>) => void
  onDelete: () => void
}) {
  const categories = useStore((s) => s.categories)
  const cat = categories.find((c) => c.id === transaction.categoryId)
  const [note, setNote] = useState(transaction.note ?? '')
  const [merchant, setMerchant] = useState(transaction.merchant ?? '')
  const [date, setDate] = useState(transaction.date)
  const [time, setTime] = useState(transaction.time)
  const [needVsWant, setNeedVsWant] = useState<NeedVsWant>(transaction.needVsWant)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ background: `${cat?.color ?? '#94A3B8'}1f`, color: cat?.color ?? '#94A3B8' }}
        >
          <CategoryIcon icon={cat?.icon ?? 'shapes'} size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg font-semibold text-slate-100">{cat?.name ?? 'Uncategorised'}</div>
          <div className="text-2xs text-slate-500">
            {transaction.type === 'expense' ? 'Spent' : 'Received'} · {PAYMENT_MODES.find((m) => m.id === transaction.paymentMode)?.label}
            {transaction.subcategory ? ` · ${transaction.subcategory}` : ''}
          </div>
        </div>
        <div className={cx('font-display text-xl font-bold tnum', transaction.type === 'expense' ? 'text-slate-100' : 'text-emerald-400')}>
          {transaction.type === 'expense' ? '−' : '+'}
          {formatMoney(transaction.amount, currency)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="label">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </label>
        <label className="block">
          <span className="label">Time</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input" />
        </label>
      </div>

      <label className="block">
        <span className="label">Note</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="What was it?" />
      </label>
      <label className="block">
        <span className="label">Merchant</span>
        <input value={merchant} onChange={(e) => setMerchant(e.target.value)} className="input" placeholder="Where?" />
      </label>

      {transaction.type === 'expense' && (
        <div>
          <span className="label">Need or want?</span>
          <div className="flex gap-2">
            {NEED_VS_WANT.map((n) => (
              <Pill key={n.id} active={needVsWant === n.id} onClick={() => setNeedVsWant(n.id)} className="flex-1 justify-center">
                {n.label}
              </Pill>
            ))}
          </div>
        </div>
      )}

      <div className="mt-2 flex items-center gap-3 border-t border-white/[0.06] pt-4">
        <button
          type="button"
          onClick={onDelete}
          className="btn-danger flex-1 py-2.5"
        >
          <Trash2 size={16} /> Delete
        </button>
        <button
          type="button"
          onClick={() => onSave({ note: note.trim() || undefined, merchant: merchant.trim() || undefined, date, time, needVsWant })}
          className="btn-primary flex-1 py-3 text-base"
        >
          Save changes
        </button>
      </div>
    </div>
  )
}

function FilterSheet({
  open,
  onClose,
  filters,
  onChange,
  categories,
}: {
  open: boolean
  onClose: () => void
  filters: Filters
  onChange: (f: Filters) => void
  categories: { id: string; name: string; icon: string; color: string; type: 'expense' | 'income' }[]
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  return (
    <Sheet open={open} onClose={onClose} title="Filters">
      <div className="flex flex-col gap-5">
        <div>
          <span className="label">Type</span>
          <div className="flex gap-2">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <Pill key={t} active={filters.type === t} onClick={() => set({ type: t })} className="flex-1 justify-center capitalize">
                {t}
              </Pill>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Category</span>
          <div className="flex flex-wrap gap-2">
            <Pill active={!filters.categoryId} onClick={() => set({ categoryId: null })}>All</Pill>
            {categories.map((c) => (
              <Pill key={c.id} active={filters.categoryId === c.id} onClick={() => set({ categoryId: c.id })}>
                {c.name}
              </Pill>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Paid by</span>
          <div className="flex flex-wrap gap-2">
            <Pill active={!filters.paymentMode} onClick={() => set({ paymentMode: null })}>All</Pill>
            {PAYMENT_MODES.map((m) => (
              <Pill key={m.id} active={filters.paymentMode === m.id} onClick={() => set({ paymentMode: m.id })}>
                {m.label}
              </Pill>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Need / want</span>
          <div className="flex flex-wrap gap-2">
            <Pill active={filters.needVsWant === 'all'} onClick={() => set({ needVsWant: 'all' })}>All</Pill>
            {NEED_VS_WANT.map((n) => (
              <Pill key={n.id} active={filters.needVsWant === n.id} onClick={() => set({ needVsWant: n.id })}>
                {n.label}
              </Pill>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Mood</span>
          <div className="flex flex-wrap gap-2">
            <Pill active={!filters.mood} onClick={() => set({ mood: null })}>Any</Pill>
            {MOODS.map((m) => (
              <Pill key={m.id} active={filters.mood === m.id} onClick={() => set({ mood: m.id })}>
                {m.emoji} {m.label}
              </Pill>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="label">Min amount</span>
            <input type="number" value={filters.min} onChange={(e) => set({ min: e.target.value })} className="input tnum" placeholder="0" />
          </label>
          <label className="block">
            <span className="label">Max amount</span>
            <input type="number" value={filters.max} onChange={(e) => set({ max: e.target.value })} className="input tnum" placeholder="∞" />
          </label>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white/[0.03] px-3.5 py-3">
          <span className="text-sm text-slate-300">Recurring only</span>
          <input
            type="checkbox"
            checked={filters.recurringOnly}
            onChange={(e) => set({ recurringOnly: e.target.checked })}
            className="h-4 w-4 accent-[rgb(var(--accent))]"
          />
        </label>

        <button type="button" onClick={onClose} className="btn-primary py-3.5 text-base">
          Show {filters.q ? 'results' : 'transactions'}
        </button>
      </div>
    </Sheet>
  )
}
