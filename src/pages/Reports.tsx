import { useMemo, useState } from 'react'
import {
  Award,
  CalendarDays,
  Download,
  FileText,
  Flower2,
  Printer,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { Card, Divider, ProgressBar, SectionTitle, cx } from '../components/ui/primitives'
import { MonthPicker } from '../components/ui/MonthPicker'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { MobileTwinTabs } from '../components/ui/MobileTwinTabs'
import { toast } from '../components/ui/Toast'
import { LogoMark } from '../components/ui/Logo'
import { buildReport } from '../utils/report'
import { monthKey, monthShortLabel, dayLabel } from '../utils/date'
import { formatMoney } from '../utils/money'

// ---------------------------------------------------------------------------
// Reports — a clean, printable monthly statement: income, spend, savings rate,
// category highlights, patterns, habit score and next-month advice.
// ---------------------------------------------------------------------------

export function Reports() {
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const budgets = useStore((s) => s.budgets)
  const incomeSources = useStore((s) => s.incomeSources)
  const preferences = useStore((s) => s.preferences)
  const profile = useStore((s) => s.profile)

  const [month, setMonth] = useState(monthKey(new Date()))
  const cur = preferences.currency

  const report = useMemo(
    () => buildReport(transactions, categories, budgets, cur, month, incomeSources),
    [transactions, categories, budgets, cur, month, incomeSources],
  )

  const monthTx = useMemo(() => transactions.filter((t) => t.date.slice(0, 7) === month), [transactions, month])
  const hasData = monthTx.length > 0

  const exportText = () => {
    const lines = [
      'FISCORA · MONTHLY MONEY REPORT',
      report.monthLabel.toUpperCase(),
      `Prepared for ${profile?.name ?? 'you'}${profile?.campus ? ` · ${profile.campus}` : ''}`,
      '='.repeat(44),
      '',
      `Total income     ${formatMoney(report.totalIncome, cur)}`,
      `Total spent      ${formatMoney(report.totalExpenses, cur)}`,
      `Remaining        ${formatMoney(report.remaining, cur)}`,
      `Savings rate     ${report.savingsRate.toFixed(0)}%`,
      '',
      'TOP CATEGORIES',
      ...report.topCategories.map((c) => `  ${c.category.name.padEnd(16)} ${formatMoney(c.amount, cur)} (${c.pct}%)`),
      '',
      'HABIT SCORE',
      `  ${report.habitScore.score}/100 · logging ${report.habitScore.loggingConsistency}% · ${report.habitScore.noSpendDays} no-spend days`,
      '',
      'MONEY PERSONALITY',
      `  ${report.personality.title}`,
      '',
      'WHAT WE NOTICED',
      ...report.patterns.map((p) => `  • ${p}`),
      '',
      'NEXT MONTH',
      ...report.advice.map((a) => `  → ${a}`),
      '',
      'Generated with Fiscora — your money companion.',
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fiscora-report-${month}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast('Report downloaded')
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Reports</h1>
          <p className="mt-0.5 text-sm text-slate-500">Your monthly statement, in plain words.</p>
        </div>
        <div className="no-print flex items-center gap-2">
          {hasData && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                title="Print report"
                aria-label="Print report"
                className="btn-ghost h-9 px-3.5 gap-2 text-xs text-slate-200 hover:text-white border border-white/10"
              >
                <Printer size={15} />
                <span className="font-semibold">Print</span>
              </button>
              <button
                type="button"
                onClick={exportText}
                title="Download report"
                aria-label="Download report"
                className="btn-ghost h-9 px-3.5 gap-2 text-xs text-slate-200 hover:text-white border border-white/10"
              >
                <Download size={15} />
                <span className="font-semibold">Download</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="no-print">
        <MobileTwinTabs
          tabs={[
            { label: 'Insights & Habits', to: '/insights', active: false },
            { label: 'Monthly Reports', to: '/reports', active: true },
          ]}
        />
      </div>

      <MonthPicker value={month} onChange={setMonth} className="no-print" />

      {!hasData ? (
        <Card>
          <EmptyState
            icon={<FileText size={22} />}
            title="No transactions this month"
            message="This month has no entries yet. Log some transactions and your statement will write itself."
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-4" id="report-sheet">
          {/* Statement header */}
          <Card className="overflow-hidden">
            <div className="relative px-5 py-6 sm:px-6">
              <div
                className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full opacity-20 blur-3xl"
                style={{ background: 'rgb(var(--accent))' }}
              />
              <div className="relative flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <LogoMark size="sm" />
                    <span className="text-2xs font-semibold uppercase tracking-[0.18em] text-slate-500">Monthly report</span>
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-50">{report.monthLabel}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {profile?.name ?? 'Student'} {profile?.campus ? `· ${profile.campus}` : ''} · prepared {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xs font-semibold uppercase tracking-[0.14em] text-slate-500">Savings rate</div>
                  <div className={cx('font-display text-3xl font-bold tnum', report.savingsRate >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                    {report.savingsRate.toFixed(0)}%
                  </div>
                  <div className="text-2xs text-slate-500">
                    {report.savingsRate >= 0 ? 'of income kept' : 'overspent'}
                  </div>
                </div>
              </div>
              <div className="relative mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4">
                <SummaryCell label="Income" value={formatMoney(report.totalIncome, cur)} tone="positive" />
                <SummaryCell label="Spent" value={formatMoney(report.totalExpenses, cur)} tone="negative" />
                <SummaryCell label="Remaining" value={formatMoney(report.remaining, cur)} tone={report.remaining >= 0 ? 'accent' : 'negative'} />
              </div>
            </div>
          </Card>

          {/* Top categories */}
          <Card className="p-5">
            <SectionTitle>
              <span className="flex items-center gap-2"><TrendingUp size={14} className="text-accent" /> Where your money went</span>
            </SectionTitle>
            {report.topCategories.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No spending recorded this month.</p>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                {report.topCategories.map((c, i) => (
                  <div key={c.category.id} className="flex items-center gap-3">
                    <span className="w-5 text-center font-display text-sm font-bold text-slate-600 tnum">{i + 1}</span>
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ background: `${c.category.color}1f`, color: c.category.color }}
                    >
                      <CategoryIcon icon={c.category.icon} size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-200">{c.category.name}</span>
                        <span className="text-slate-300 tnum">
                          {formatMoney(c.amount, cur)} <span className="text-2xs text-slate-500">· {c.pct}%</span>
                        </span>
                      </div>
                      <ProgressBar value={c.amount} max={Math.max(...report.topCategories.map((x) => x.amount))} color={c.category.color} className="mt-1.5" height={6} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Highlights */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <HighlightCard
              icon={<CalendarDays size={16} className="text-amber-300" />}
              label="Biggest day"
              value={report.biggestDay ? formatMoney(report.biggestDay.amount, cur) : '—'}
              sub={report.biggestDay ? dayLabel(report.biggestDay.date) : 'No spend days'}
            />
            <HighlightCard
              icon={<TrendingUp size={16} className="text-sky-300" />}
              label="Highest week"
              value={report.highestWeek ? formatMoney(report.highestWeek.amount, cur) : '—'}
              sub={report.highestWeek?.label ?? 'Flat month'}
            />
            <HighlightCard
              icon={<TrendingDown size={16} className="text-rose-300" />}
              label="Overspent categories"
              value={String(report.overspentCategories.length)}
              sub={report.overspentCategories[0]?.category.name ?? 'None — good job'}
            />
          </div>

          {/* Pattern + habit */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <SectionTitle><span className="flex items-center gap-2"><Flower2 size={14} className="text-accent" /> What we noticed</span></SectionTitle>
              <ul className="mt-3 flex flex-col gap-2.5">
                {report.patterns.map((p, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-400">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/60" />
                    {p}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-5">
              <SectionTitle><span className="flex items-center gap-2"><Award size={14} className="text-accent" /> Habit score</span></SectionTitle>
              <div className="mt-3 flex items-center gap-4">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="rgb(var(--accent))"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={`${(report.habitScore.score / 100) * 201} 201`}
                    />
                  </svg>
                  <span className="absolute font-display text-xl font-bold text-slate-100 tnum">{report.habitScore.score}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-semibold tracking-tight text-slate-100">
                      {report.personality.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{report.personality.blurb}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 text-center">
                <div>
                  <div className="font-display text-base font-bold text-slate-100 tnum">{report.habitScore.loggingConsistency}%</div>
                  <div className="text-2xs text-slate-500">logged</div>
                </div>
                <div>
                  <div className="font-display text-base font-bold text-slate-100 tnum">{report.habitScore.noSpendDays}</div>
                  <div className="text-2xs text-slate-500">no-spend days</div>
                </div>
                <div>
                  <div className="font-display text-base font-bold text-slate-100 tnum">{report.habitScore.overspendDays}</div>
                  <div className="text-2xs text-slate-500">over pace</div>
                </div>
              </div>
            </Card>
          </div>

          {/* Advice */}
          <Card className="p-5">
            <SectionTitle><span className="flex items-center gap-2"><Sparkles size={14} className="text-accent" /> Advice for next month</span></SectionTitle>
            <div className="mt-3 flex flex-col gap-2.5">
              {report.advice.map((a, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl bg-accent/6 px-3.5 py-3 ring-1 ring-accent/12">
                  <Sparkles size={15} className="mt-0.5 shrink-0 text-accent" />
                  <span className="text-sm leading-relaxed text-slate-300">{a}</span>
                </div>
              ))}
            </div>
            <Divider className="my-4" />
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                {monthShortLabel(month)} {new Date(parseInt(month.slice(0, 4)), parseInt(month.slice(5, 7)) - 1, 1).getFullYear()} · {report.totalIncome > 0 ? `${report.totalExpenses / report.totalIncome * 100 | 0}% of income spent` : 'no income recorded'}
              </span>
              <span className="flex items-center gap-1.5 text-2xs text-slate-600">
                <Flower2 size={12} className="text-accent" /> Fiscora statement
              </span>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

function SummaryCell({ label, value, tone }: { label: string; value: string; tone: 'positive' | 'negative' | 'accent' }) {
  const toneClass = { positive: 'text-emerald-400', negative: 'text-rose-400', accent: 'text-accent' }[tone]
  return (
    <div>
      <div className="text-2xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={cx('mt-0.5 font-display text-lg font-bold tnum', toneClass)}>{value}</div>
    </div>
  )
}

function HighlightCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-wide text-slate-500">
        {icon}
        {label}
      </div>
      <div className="mt-2 font-display text-xl font-bold text-slate-100 tnum">{value}</div>
      <div className="mt-0.5 truncate text-2xs text-slate-500">{sub}</div>
    </Card>
  )
}
