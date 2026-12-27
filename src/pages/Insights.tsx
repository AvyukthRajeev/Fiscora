import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Brain,
  CalendarCheck2,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Info,
  Lightbulb,
  PieChart,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { PersonalityIcon } from '../components/ui/PersonalityIcon'
import { Card, SectionTitle, Stat, cx } from '../components/ui/primitives'
import { WeekdayBars, CategoryDonut } from '../components/charts/charts'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { EmptyState } from '../components/ui/EmptyState'
import { MobileTwinTabs } from '../components/ui/MobileTwinTabs'
import {
  categoryBreakdown,
  detectBursts,
  monthTotals,
  monthOverMonth,
  timeOfDayPattern,
  weekdayPattern,
} from '../utils/analytics'
import { computeHabitScore, habitBand, loggingStreak, noSpendStreak } from '../utils/habits'
import { computePersonality } from '../utils/personality'
import { daysInMonth, monthKey, monthLabel } from '../utils/date'
import { formatMoney } from '../utils/money'

// ---------------------------------------------------------------------------
// Insights — the coaching layer: habit score, money personality, coach notes,
// and spending patterns. This is where Fiscora becomes an advisor.
// ---------------------------------------------------------------------------

export function Insights() {
  const navigate = useNavigate()
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const preferences = useStore((s) => s.preferences)
  const insights = useStore((s) => s.insights)
  const budgets = useStore((s) => s.budgets)
  const profile = useStore((s) => s.profile)
  const dismissInsight = useStore((s) => s.dismissInsight)

  const month = monthKey(new Date())
  const cur = preferences.currency

  const view = useMemo(() => {
    const overall = budgets.find((b) => b.month === month && b.categoryId === null)
    const budget = overall?.amount ?? profile?.monthlyIncome ?? 0
    const dailyBudget = budget / daysInMonth(month)
    return {
      habit: computeHabitScore(transactions, month, dailyBudget),
      personality: computePersonality(transactions, month),
      weekday: weekdayPattern(transactions, month),
      timeOfDay: timeOfDayPattern(transactions, month),
      breakdown: categoryBreakdown(transactions, categories, month, 'expense'),
      mom: monthOverMonth(transactions, categories, month),
      bursts: detectBursts(transactions, month),
      totals: monthTotals(transactions, month),
      logging: loggingStreak(transactions),
      noSpend: noSpendStreak(transactions),
    }
  }, [transactions, categories, budgets, month, profile])

  const { habit, personality, weekday, timeOfDay, breakdown, mom, bursts, totals, logging, noSpend } = view
  const band = habitBand(habit.score)
  const visibleInsights = insights.filter((i) => !i.read).slice(0, 6)

  const timeTotal = timeOfDay.reduce((s, t) => s + t.amount, 0)
  const topTime = [...timeOfDay].sort((a, b) => b.amount - a.amount)[0]
  const momRisers = mom.filter((m) => m.cur > m.prev && m.prev > 0).sort((a, b) => b.deltaPct - a.deltaPct).slice(0, 4)

  if (transactions.length === 0) {
    return (
      <div className="animate-fade-up">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Insights</h1>
        <div className="mt-4">
          <MobileTwinTabs
            tabs={[
              { label: 'Insights & Habits', to: '/insights', active: true },
              { label: 'Monthly Reports', to: '/reports', active: false },
            ]}
          />
        </div>
        <Card className="mt-5">
          <EmptyState
            icon={<Lightbulb size={22} />}
            title="Insights need data"
            message="Log a few days of spending and Fiscora will start spotting patterns, scoring habits and coaching you."
            action={
              <button type="button" onClick={() => navigate('/add?type=expense')} className="btn-primary">
                Add expense
              </button>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">Insights</h1>
        <p className="mt-0.5 text-sm text-slate-500">{monthLabel(month)} · how your money moves</p>
      </div>

      <MobileTwinTabs
        tabs={[
          { label: 'Insights & Habits', to: '/insights', active: true },
          { label: 'Monthly Reports', to: '/reports', active: false },
        ]}
      />

      {/* Habit score hero */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
              <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="rgb(var(--accent))"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${(habit.score / 100) * 314} 314`}
                className="transition-all duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-4xl font-bold text-slate-50 tnum">{habit.score}</span>
              <span className="text-2xs font-semibold uppercase tracking-widest text-slate-500">habit</span>
            </div>
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <Trophy size={16} style={{ color: band.color }} />
              <span className="font-display text-lg font-semibold tracking-tight text-slate-100">{band.label} month</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">{band.blurb}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Stat label="Logging" value={`${habit.loggingConsistency}%`} tone="accent" />
              <Stat label="No-spend days" value={habit.noSpendDays} />
              <Stat label="Low-spend days" value={habit.lowSpendDays} />
              <Stat label="Overspend days" value={habit.overspendDays} tone={habit.overspendDays > 0 ? 'warning' : 'default'} />
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StreakTile icon={<Flame size={16} className="text-amber-400" />} label="Logging streak" value={`${logging}d`} />
          <StreakTile icon={<CalendarCheck2 size={16} className="text-accent" />} label="No-spend streak" value={`${noSpend}d`} />
          <StreakTile icon={<Check size={16} className="text-emerald-400" />} label="Need/want tagged" value={`${habit.needVsWantBalance}%`} />
          <StreakTile
            icon={<Sparkles size={16} className="text-sky-400" />}
            label="Spend bursts"
            value={bursts.length > 0 ? `${bursts.length} days` : 'none'}
            tone={bursts.length > 0 ? 'warn' : 'ok'}
          />
        </div>
      </Card>

      {/* Personality + coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle><span className="flex items-center gap-2"><Brain size={14} className="text-accent" /> Money personality</span></SectionTitle>
          <div className="mt-4 flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent/10 ring-1 ring-accent/20">
              <PersonalityIcon iconKey={personality.iconKey} size={24} className="text-accent" />
            </span>
            <div>
              <div className="font-display text-lg font-semibold tracking-tight text-slate-100">{personality.title}</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{personality.blurb}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-1.5">
            {personality.strengths.map((s) => (
              <div key={s} className="flex items-center gap-2 text-sm text-slate-300">
                <Check size={14} className="shrink-0 text-emerald-400" /> {s}
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-accent/6 p-3 ring-1 ring-accent/12">
            <div className="text-2xs font-semibold uppercase tracking-wide text-accent">One thing to try</div>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">{personality.focus[0]}</p>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle
            action={
              visibleInsights.length > 0 ? (
                <span className="flex items-center gap-1 text-2xs text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-soft" /> live
                </span>
              ) : null
            }
          >
            <span className="flex items-center gap-2"><Lightbulb size={14} className="text-accent" /> Money coach</span>
          </SectionTitle>
          {visibleInsights.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Your coach is quiet right now — the numbers are looking steady. Check back as the month unfolds.
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-2.5">
              {visibleInsights.map((ins) => (
                <div key={ins.id} className="group flex items-start gap-3 rounded-xl bg-white/[0.03] p-3.5">
                  <span
                    className={cx(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      ins.kind === 'warning' && 'bg-rose-500/12 text-rose-300',
                      ins.kind === 'positive' && 'bg-emerald-500/12 text-emerald-300',
                      ins.kind === 'suggestion' && 'bg-sky-500/12 text-sky-300',
                      ins.kind === 'info' && 'bg-accent/12 text-accent',
                    )}
                  >
                    {ins.kind === 'positive' ? <Sparkles size={15} /> : <Info size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-200">{ins.title}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-slate-400">{ins.message}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissInsight(ins.id)}
                    aria-label="Dismiss"
                    className="shrink-0 rounded-lg p-1 text-slate-600 opacity-0 transition-opacity hover:text-slate-300 group-hover:opacity-100"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Patterns: weekday, time of day */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle><span className="flex items-center gap-2"><CalendarCheck2 size={14} className="text-accent" /> Spending by weekday</span></SectionTitle>
          <div className="mt-3">
            <WeekdayBars data={weekday} currency={cur} />
          </div>
          {(() => {
            const daysWithData = weekday.filter((w) => w.amount > 0)
            const maxAmount = Math.max(...weekday.map((w) => w.amount), 0)
            const peakDay = weekday.find((w) => w.amount === maxAmount && w.amount > 0)
            if (daysWithData.length === 0) {
              return <PatternNote text="No spending data this month yet. Add an expense and the pattern will start to appear." />
            }
            if (daysWithData.length <= 2) {
              return <PatternNote text={`Only ${daysWithData.length} day${daysWithData.length > 1 ? 's' : ''} logged so far — a few more will reveal your rhythm.`} />
            }
            if (peakDay && peakDay.amount > maxAmount * 0.7 && daysWithData.length >= 3) {
              return <PatternNote text={`${peakDay.label} is your biggest spending day — you could plan ahead on ${peakDay.label}s.`} />
            }
            return <PatternNote text="Your spending stays fairly level across the week — a healthy baseline." />
          })()}
        </Card>

        <Card className="p-5">
          <SectionTitle><span className="flex items-center gap-2"><Clock size={14} className="text-accent" /> When you spend</span></SectionTitle>
          {timeTotal > 0 ? (
            <div className="mt-4 flex flex-col gap-2.5">
              {timeOfDay.map((t) => {
                const pct = (t.amount / timeTotal) * 100
                return (
                  <div key={t.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-slate-400">{t.label}</span>
                      <span className="font-medium text-slate-200 tnum">{formatMoney(t.amount, cur)} · {Math.round(pct)}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          background: t.label === topTime?.label ? 'rgb(var(--accent))' : 'rgba(255,255,255,0.25)',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
              <PatternNote text={`Most spending happens in the ${topTime?.label.toLowerCase()} hours.`} />
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center justify-center py-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
                <Clock size={20} />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-300">Building your pattern</p>
              <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-slate-500">A few more days of logging will reveal when your money flows.</p>
            </div>
          )}
        </Card>
      </div>

      {/* Month-over-month movers + category mix */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle><span className="flex items-center gap-2"><TrendingUp size={14} className="text-accent" /> Category movers</span></SectionTitle>
          {momRisers.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center py-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
                <TrendingUp size={20} />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-300">Steady so far</p>
              <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-slate-500">No category is growing much vs last month — that stability is a quiet win.</p>
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-2">
              {momRisers.map((m) => (
                <div key={m.category.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ background: `${m.category.color}1f`, color: m.category.color }}
                  >
                    <CategoryIcon icon={m.category.icon} size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-200">{m.category.name}</div>
                    <div className="text-2xs text-slate-500 tnum">
                      {formatMoney(m.prev, cur)} → {formatMoney(m.cur, cur)}
                    </div>
                  </div>
                  <span className="chip border border-amber-400/20 bg-amber-400/10 text-amber-300 tnum">
                    +{m.deltaPct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionTitle><span className="flex items-center gap-2"><PieChart size={14} className="text-accent" /> Category balance</span></SectionTitle>
          {breakdown.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Nothing spent yet this month.</p>
          ) : (
            <div className="mt-3">
              <CategoryDonut
                data={breakdown.slice(0, 6).map((c) => ({ name: c.category.name, value: c.amount, color: c.category.color }))}
                currency={cur}
                centerLabel="spent"
                centerValue={formatMoney(totals.expenses, cur)}
              />
              <div className="mt-2 flex flex-col gap-1.5">
                {breakdown.slice(0, 4).map((c) => (
                  <div key={c.category.id} className="flex items-center gap-2 text-xs">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c.category.color }} />
                    <span className="min-w-0 flex-1 truncate text-slate-400">{c.category.name}</span>
                    <span className="text-slate-500 tnum">{c.pct}%</span>
                    <span className="w-14 text-right font-medium text-slate-200 tnum">{formatMoney(c.amount, cur)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Bursts */}
      {bursts.length > 0 && (
        <Card className="p-5">
          <SectionTitle>
            <span className="flex items-center gap-2"><Flame size={14} className="text-amber-400" /> Spending bursts</span>
          </SectionTitle>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {bursts.length} day{bursts.length > 1 ? 's' : ''} this month ran well above your average pace.
            Big days happen — noticing them is the first win.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {bursts.slice(0, 6).map((b) => (
              <span key={b.date} className="chip border-white/[0.07] bg-white/[0.04] text-slate-300">
                {new Date(b.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {formatMoney(b.amount, cur)}
              </span>
            ))}
          </div>
        </Card>
      )}

      <button
        type="button"
        onClick={() => navigate('/reports')}
        className="btn-ghost w-full py-3.5"
      >
        Open monthly report <ChevronRight size={16} />
      </button>
    </div>
  )
}

function StreakTile({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone?: 'ok' | 'warn' }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-3">
      {icon}
      <div className="min-w-0">
        <div className={cx('font-display text-base font-bold tnum', tone === 'warn' ? 'text-amber-300' : tone === 'ok' ? 'text-emerald-300' : 'text-slate-100')}>
          {value}
        </div>
        <div className="truncate text-2xs text-slate-500">{label}</div>
      </div>
    </div>
  )
}

function PatternNote({ text }: { text: string }) {
  return (
    <div className="mt-3 flex items-start gap-2 rounded-xl bg-accent/6 px-3 py-2.5 text-2xs leading-relaxed text-slate-400 ring-1 ring-accent/10">
      <Sparkles size={12} className="mt-0.5 shrink-0 text-accent" />
      {text}
    </div>
  )
}

