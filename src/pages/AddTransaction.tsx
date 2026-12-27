import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Plus } from 'lucide-react'
import { useStore } from '../store/useStore'
import { AmountInput } from '../components/ui/AmountInput'
import { Card, Pill, Segmented, cx } from '../components/ui/primitives'
import { Sheet } from '../components/ui/Sheet'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { toast } from '../components/ui/Toast'
import type { MoodTag, NeedVsWant, PaymentMode, TransactionType } from '../types'
import { MOODS, NEED_VS_WANT, PAYMENT_MODES } from '../types'
import { todayISO, nowTime } from '../utils/date'
import { formatMoney, money } from '../utils/money'

// ---------------------------------------------------------------------------
// Add transaction — the fastest log in the app. Big number keypad, one-tap
// categories (recent first), and a collapsible "more" panel for details.
// ---------------------------------------------------------------------------

export function AddTransaction() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { categories, addTransaction, preferences, transactions, profile, goals } = useStore()

  const [type, setType] = useState<TransactionType>(params.get('type') === 'income' ? 'income' : 'expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState(nowTime())
  const [note, setNote] = useState('')
  const [merchant, setMerchant] = useState('')
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('upi')
  const [needVsWant, setNeedVsWant] = useState<NeedVsWant>('need')
  const [mood, setMood] = useState<MoodTag | undefined>(undefined)
  const [recurring, setRecurring] = useState(false)
  const [goalId, setGoalId] = useState<string | null>(null)
  const [showMore, setShowMore] = useState(false)
  const [showBeforeBuy, setShowBeforeBuy] = useState(false)
  const [beforeBuyAnswers, setBeforeBuyAnswers] = useState<boolean[]>([])
  const [subcategory, setSubcategory] = useState<string | null>(null)

  const parsed = parseFloat(amount) || 0

  const expenseCats = useMemo(() => categories.filter((c) => c.type === 'expense'), [categories])
  const incomeCats = useMemo(() => categories.filter((c) => c.type === 'income'), [categories])
  const activeCats = type === 'expense' ? expenseCats : incomeCats

  const recentCategoryIds = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of transactions) {
      if (t.type !== type) continue
      counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id)
  }, [transactions, type])

  // Default category: most recent
  useEffect(() => {
    if (!categoryId && recentCategoryIds.length > 0) setCategoryId(recentCategoryIds[0])
  }, [recentCategoryIds, categoryId])

  const selectedCategory = categories.find((c) => c.id === categoryId)

  // ----- Before-you-buy gate for large wants -----
  const beforeBuyEnabled = preferences.beforeYouBuyEnabled
  const isLargeWant =
    type === 'expense' &&
    beforeBuyEnabled &&
    parsed >= (profile?.monthlyIncome ? profile.monthlyIncome * 0.08 : 500) &&
    needVsWant !== 'need'

  const submit = () => {
    if (parsed <= 0 || !categoryId) {
      toast(parsed <= 0 ? 'Enter an amount first' : 'Pick a category', 'warning')
      return
    }
    if (isLargeWant && beforeBuyAnswers.length < 4) {
      setShowBeforeBuy(true)
      return
    }
    addTransaction({
      type,
      amount: money(parsed),
      categoryId,
      subcategory: subcategory ?? undefined,
      date,
      time: time || '12:00',
      note: note.trim() || undefined,
      merchant: merchant.trim() || undefined,
      paymentMode,
      needVsWant,
      mood,
      tags: [],
      recurring,
      goalId,
    })
    toast(`Logged ${formatMoney(parsed, preferences.currency)}${selectedCategory ? ` in ${selectedCategory.name}` : ''}`)
    navigate('/')
  }

  const quickAdd = (catId: string) => {
    if (parsed <= 0) {
      toast('Enter an amount first', 'warning')
      return
    }
    const cat = categories.find((c) => c.id === catId)!
    addTransaction({
      type,
      amount: money(parsed),
      categoryId: catId,
      subcategory: cat.subcategories[0] ?? undefined,
      date,
      time: nowTime(),
      note: note.trim() || undefined,
      merchant: merchant.trim() || undefined,
      paymentMode,
      needVsWant,
      mood,
      tags: [],
      recurring: false,
      goalId: null,
    })
    toast(`Saved ${formatMoney(parsed, preferences.currency)} → ${cat.name}`)
    navigate('/')
  }

  const currency = preferences.currency

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 animate-fade-up">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">New entry</h1>
        <button type="button" onClick={() => navigate(-1)} className="btn-subtle text-sm">Cancel</button>
      </div>

      <Segmented
        value={type}
        onChange={(t) => {
          setType(t)
          setCategoryId(null)
          setNeedVsWant(t === 'income' ? 'need' : 'need')
        }}
        options={[
          { value: 'expense', label: 'I spent' },
          { value: 'income', label: 'I got money' },
        ]}
        className="w-full"
      />

      <Card className="p-5">
        <AmountInput value={amount} onChange={setAmount} currency={currency} autofocus />

        {/* quick-add chips */}
        {parsed > 0 && recentCategoryIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.05] pt-4">
            <span className="text-2xs font-semibold uppercase tracking-wide text-slate-500">Quick add</span>
            {recentCategoryIds.slice(0, 4).map((id) => {
              const c = categories.find((x) => x.id === id)
              if (!c) return null
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => quickAdd(id)}
                  className="chip border border-accent/20 bg-accent/8 text-accent hover:bg-accent/15 transition-colors"
                >
                  <CategoryIcon icon={c.icon} size={12} /> {c.name} · {formatMoney(parsed, currency)}
                </button>
              )
            })}
          </div>
        )}
      </Card>

      {/* Category picker */}
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="stat-label">Category</span>
          {recentCategoryIds.length > 0 && (
            <span className="text-2xs text-slate-500">frequently used first</span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {activeCats.map((c) => {
            const active = c.id === categoryId
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategoryId(c.id)
                  setSubcategory(null)
                }}
                className={cx(
                  'flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-3 transition-all duration-200',
                  active
                    ? 'border-accent/40 bg-accent/10'
                    : 'border-white/[0.05] hover:border-white/[0.12] glass',
                )}
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ background: active ? `${c.color}2b` : `${c.color}1a`, color: c.color }}
                >
                  <CategoryIcon icon={c.icon} size={17} />
                </span>
                <span className={cx('w-full truncate px-0.5 text-center text-2xs font-medium', active ? 'text-slate-100' : 'text-slate-400')}>
                  {c.name}
                </span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => navigate('/settings?tab=categories')}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-white/[0.08] px-1 py-3 text-slate-500 transition-colors hover:border-white/[0.2] hover:text-slate-300"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.03]">
              <Plus size={17} />
            </span>
            <span className="text-2xs font-medium">New</span>
          </button>
        </div>
      </div>

      {/* Subcategory picker */}
      {selectedCategory && selectedCategory.subcategories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedCategory.subcategories.map((s) => (
            <Pill key={s} active={subcategory === s} onClick={() => setSubcategory(subcategory === s ? null : s)}>
              {s}
            </Pill>
          ))}
        </div>
      )}

      {/* Need vs want quick chips (expense only) */}
      {type === 'expense' && (
        <div className="flex gap-2">
          {NEED_VS_WANT.map((n) => (
            <Pill
              key={n.id}
              active={needVsWant === n.id}
              onClick={() => setNeedVsWant(n.id)}
              className="flex-1 justify-center py-2"
            >
              {n.label}
            </Pill>
          ))}
        </div>
      )}

      {/* More details toggle */}
      <button
        type="button"
        onClick={() => setShowMore((v) => !v)}
        className="flex items-center justify-center gap-1.5 text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500 hover:text-slate-300"
      >
        {showMore ? 'Fewer details' : 'Add details'}
        <ChevronDown size={13} className={cx('transition-transform', showMore && 'rotate-180')} />
      </button>

      {showMore && (
        <Card className="flex flex-col gap-4 p-5 animate-fade-in">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="input" />
            </Field>
            <Field label="Time">
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input" />
            </Field>
          </div>
          <Field label="Note">
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. pizza with squad" className="input" />
          </Field>
          <Field label="Merchant / place">
            <input value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="e.g. Domino’s, Metro, Amazon" className="input" />
          </Field>
          <Field label="Paid by">
            <div className="flex flex-wrap gap-2">
              {PAYMENT_MODES.map((m) => (
                <Pill key={m.id} active={paymentMode === m.id} onClick={() => setPaymentMode(m.id)}>
                  {m.label}
                </Pill>
              ))}
            </div>
          </Field>
          {type === 'expense' && (
            <>
              <Field label="How are you feeling about it?">
                <div className="flex flex-wrap gap-2">
                  {MOODS.map((m) => (
                    <Pill key={m.id} active={mood === m.id} onClick={() => setMood(mood === m.id ? undefined : m.id)}>
                      <span className="mr-1">{m.emoji}</span>
                      {m.label}
                    </Pill>
                  ))}
                </div>
              </Field>
              <Field label="Link to a goal bucket">
                <select
                  value={goalId ?? ''}
                  onChange={(e) => setGoalId(e.target.value || null)}
                  className="input appearance-none"
                >
                  <option value="">Not linked</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} · {formatMoney(g.target, currency)}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="text-sm text-slate-300">Recurring expense</span>
                <input
                  type="checkbox"
                  checked={recurring}
                  onChange={(e) => setRecurring(e.target.checked)}
                  className="h-4 w-4 accent-[rgb(var(--accent))]"
                />
              </label>
            </>
          )}
        </Card>
      )}

      <button type="button" onClick={submit} disabled={parsed <= 0 || !categoryId} className="btn-primary h-[52px] w-full text-base">
        {type === 'expense' ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
        Save {formatMoney(parsed, currency)} as {type}
      </button>

      <p className="pb-2 text-center text-2xs text-slate-600">
        Logging takes seconds — the dashboard updates instantly.
      </p>

      {/* Before-you-buy sheet */}
      <Sheet
        open={showBeforeBuy}
        onClose={() => setShowBeforeBuy(false)}
        title="Pause · Before you buy"
        size="md"
        footer={
          <div className="mb-4 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setShowBeforeBuy(false)} className="btn-ghost py-2.5 text-sm">
              Skip
            </button>
            <button
              type="button"
              className="btn-primary py-2.5 text-sm"
              onClick={() => {
                setShowBeforeBuy(false)
                submit()
              }}
            >
              Proceed
            </button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-accent/8 p-4 text-sm leading-relaxed text-slate-300 ring-1 ring-accent/15">
            This is a <b className="text-slate-100">{formatMoney(parsed, currency)}</b> purchase. Four quick questions —
            no judgement, just clarity.
          </div>
          {[
            'Can I delay this purchase by a day?',
            'Will this stress my budget this week?',
            'Am I buying this for myself or to impress others?',
            'Have I compared prices before deciding?',
          ].map((q, i) => (
            <div key={q} className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-200">Q{i + 1}</div>
                <div className="text-sm text-slate-400">{q}</div>
              </div>
              <div className="flex shrink-0 gap-2">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    onClick={() => {
                      const next = [...beforeBuyAnswers]
                      next[i] = v
                      setBeforeBuyAnswers(next)
                    }}
                    className={cx(
                      'rounded-xl border px-5 py-2.5 text-sm font-semibold transition-all',
                      beforeBuyAnswers[i] === v
                        ? v
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                        : 'border-white/[0.08] text-slate-500 hover:text-slate-300',
                    )}
                  >
                    {v ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {beforeBuyAnswers.filter(Boolean).length >= 3 && (
            <div className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-300 ring-1 ring-emerald-500/20">
              This one looks like a keeper. Enjoy it guilt-free. 🎉
            </div>
          )}
          {beforeBuyAnswers.filter(Boolean).length <= 1 && beforeBuyAnswers.length === 4 && (
            <div className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-300 ring-1 ring-amber-500/20">
              Two no’s is a strong signal. A 24-hour wait usually answers this for you.
            </div>
          )}
        </div>
      </Sheet>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}
