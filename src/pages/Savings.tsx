import { useMemo, useState } from 'react'
import { ArrowDownToLine, Coins, Plus, Trash2, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import { Card, SectionTitle } from '../components/ui/primitives'
import { Sheet } from '../components/ui/Sheet'
import { EmptyState } from '../components/ui/EmptyState'
import { MonthPicker } from '../components/ui/MonthPicker'
import { AddSavingsSheet } from '../components/savings/AddSavingsSheet'
import { MobileTwinTabs } from '../components/ui/MobileTwinTabs'
import { toast } from '../components/ui/Toast'
import { savingsSummary } from '../utils/analytics'
import { monthKey, monthLabel, relativeDay } from '../utils/date'
import { formatMoney } from '../utils/money'

// ---------------------------------------------------------------------------
// Savings — a dedicated place to see what you've set aside. Manual deposits
// are editable here; the "saved from last month" figure is derived from the
// ledger (last month's unspent income carried forward) so it always stays in
// sync with your actual spending.
// ---------------------------------------------------------------------------

export function Savings() {
  const savings = useStore((s) => s.savings)
  const transactions = useStore((s) => s.transactions)
  const incomeSources = useStore((s) => s.incomeSources)
  const preferences = useStore((s) => s.preferences)
  const deleteSavingsEntry = useStore((s) => s.deleteSavingsEntry)

  const [month, setMonth] = useState(monthKey(new Date()))
  const [showAdd, setShowAdd] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const cur = preferences.currency
  const isCurrentMonth = month === monthKey(new Date())

  const monthEntries = useMemo(
    () =>
      savings
        .filter((e) => e.date.slice(0, 7) === month)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [savings, month],
  )

  const summary = useMemo(
    () => savingsSummary(savings, transactions, incomeSources, month),
    [savings, transactions, incomeSources, month],
  )

  const allTimeSaved = useMemo(() => savings.reduce((sum, e) => sum + e.amount, 0), [savings])
  const deleting = savings.find((e) => e.id === confirmDelete)

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Savings</h1>
          <p className="mt-0.5 text-sm text-slate-500">Money you set aside — by hand or by not spending.</p>
        </div>
        {isCurrentMonth && (
          <button type="button" onClick={() => setShowAdd(true)} className="btn-primary px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm shrink-0">
            <Plus size={16} /> <span>Add savings</span>
          </button>
        )}
      </div>

      <MobileTwinTabs
        tabs={[
          { label: 'Savings & Vaults', to: '/savings', active: true },
          { label: 'Goal Buckets', to: '/goals', active: false },
        ]}
      />

      <MonthPicker value={month} onChange={setMonth} />

      {/* Month summary — manual + saved from last month */}
      <Card className="p-5">
        <SectionTitle>
          <span className="flex items-center gap-2"><Coins size={14} className="text-accent" /> {monthLabel(month)}</span>
        </SectionTitle>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-display text-3xl font-bold tracking-tight text-slate-50 tnum">{formatMoney(summary.total, cur)}</span>
          <span className="text-sm text-slate-500">saved</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wide text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Put in this month
            </div>
            <div className="mt-1 font-display text-lg font-semibold text-emerald-300 tnum">{formatMoney(summary.manual, cur)}</div>
          </div>
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wide text-slate-500">
              <span className="h-2 w-2 rounded-full bg-violet-400" /> Saved last month
            </div>
            <div className="mt-1 font-display text-lg font-semibold text-violet-300 tnum">{formatMoney(summary.rollover, cur)}</div>
          </div>
        </div>
        <div className="mt-3 text-2xs leading-relaxed text-slate-600">
          “Saved last month” is money you didn’t spend last month that carried over. Together these show how much you’ve saved this month.
        </div>
      </Card>

      {/* All-time pool */}
      <Card className="flex items-center justify-between gap-3 p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent ring-1 ring-accent/25">
            <ArrowDownToLine size={18} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-slate-200">Total in your savings pool</div>
            <div className="text-2xs text-slate-500">every deposit you’ve logged so far</div>
          </div>
        </div>
        <div className="font-display text-xl font-bold text-slate-100 tnum">{formatMoney(allTimeSaved, cur)}</div>
      </Card>

      {/* Deposits for this month */}
      <Card className="p-4 sm:p-5">
        <SectionTitle>
          <span className="flex items-center gap-2"><ArrowDownToLine size={14} className="text-accent" /> Deposits · {monthLabel(month)}</span>
        </SectionTitle>
        {monthEntries.length === 0 ? (
          <EmptyState
            icon={<Coins size={22} />}
            title={isCurrentMonth ? 'Nothing set aside yet this month' : `No deposits in ${monthLabel(month)}`}
            message="Even small amounts add up. Log what you put aside and watch the cushion grow."
            action={
              isCurrentMonth ? (
                <button type="button" onClick={() => setShowAdd(true)} className="btn-primary">
                  <Plus size={16} /> Add savings
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="mt-2 flex flex-col gap-2">
            {monthEntries.map((e) => (
              <div key={e.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-300">
                  <ArrowDownToLine size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-200">{e.note ?? 'Saved'}</div>
                  <div className="text-2xs text-slate-500">{relativeDay(e.date)}</div>
                </div>
                <div className="font-display font-semibold text-emerald-300 tnum">{formatMoney(e.amount, cur)}</div>
                <button
                  type="button"
                  aria-label="Remove this deposit"
                  onClick={() => setConfirmDelete(e.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <AddSavingsSheet open={showAdd} onClose={() => setShowAdd(false)} />

      <Sheet
        open={Boolean(deleting)}
        onClose={() => setConfirmDelete(null)}
        title="Remove deposit?"
        size="sm"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setConfirmDelete(null)} className="btn-ghost py-3 text-base">Keep it</button>
            <button
              type="button"
              onClick={() => {
                if (deleting) {
                  deleteSavingsEntry(deleting.id)
                  toast('Deposit removed')
                }
                setConfirmDelete(null)
              }}
              className="btn-danger py-3 text-base"
            >
              <X size={16} /> Remove
            </button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-slate-400">
          {deleting
            ? `${formatMoney(deleting.amount, cur)} logged ${relativeDay(deleting.date)}${deleting.note ? ` · ${deleting.note}` : ''}`
            : ''}{' '}
          will be removed from your savings.
        </p>
      </Sheet>
    </div>
  )
}
