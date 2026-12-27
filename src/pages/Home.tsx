import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Coins,
  Flame,
  Info,
  Lightbulb,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { PersonalityIcon } from '../components/ui/PersonalityIcon'
import { Card, ProgressBar, SectionTitle, Stat, cx } from '../components/ui/primitives'
import { Counter } from '../components/ui/Counter'
import { TransactionItem } from '../components/transactions/TransactionItem'
import { QuickLog } from '../components/transactions/QuickLog'
import { WeeklyNudge } from '../components/ui/WeeklyNudge'
import { SpendAreaChart, CategoryDonut, WeeklyBars } from '../components/charts/charts'
import {
  budgetUsage,
  burnoutDate,
  categoryBreakdown,
  dailySpendSeries,
  monthIncomeFromSources,
  monthTotals,
  safeToSpendToday,
  savingsSummary,
  todaySpend,
  weekSpend,
  weeklySpend,
} from '../utils/analytics'
import { computeHabitScore, habitBand } from '../utils/habits'
import { computePersonality } from '../utils/personality'
import { monthKey, monthLabel, daysInMonth } from '../utils/date'
import { formatMoney, money } from '../utils/money'
import { EmptyState } from '../components/ui/EmptyState'
import { AddSavingsSheet } from '../components/savings/AddSavingsSheet'

export function Home() {
  const navigate = useNavigate()
  const profile = useStore((s) => s.profile)
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const budgets = useStore((s) => s.budgets)
  const preferences = useStore((s) => s.preferences)
  const incomeSources = useStore((s) => s.incomeSources)
  const savings = useStore((s) => s.savings)
  const insights = useStore((s) => s.insights)
  const debts = useStore((s) => s.debts || [])

  const [showAddSavings, setShowAddSavings] = useState(false)

  const month = monthKey(new Date())
  const cur = preferences.currency

  const view = useMemo(() => {
    const totals = monthTotals(transactions, month)
    const overall = budgetUsage(budgets, transactions, categories, month).find((b) => b.category === null)
    const budget = (overall?.budget ?? profile?.monthlyIncome ?? totals.income) || 0
    const dailyBudget = budget / daysInMonth(month)
    const safe = safeToSpendToday(transactions, month, budget)
    const burn = burnoutDate(transactions, month, budget)
    const catBreak = categoryBreakdown(transactions, categories, month, 'expense')
    const daily = dailySpendSeries(transactions, month).map((d) => ({
      ...d,
      label: String(new Date(d.date + 'T00:00:00').getDate()),
    }))
    const habit = computeHabitScore(transactions, month, dailyBudget)
    const band = habitBand(habit.score)
    const personality = computePersonality(transactions, month)
    const weeks = weeklySpend(transactions, month)
    const today = todaySpend(transactions)
    const thisWeek = weekSpend(transactions, preferences.weekStartsOn)
    // Combine transaction income with recurring income sources
    const sourcesIncome = monthIncomeFromSources(incomeSources, month)
    const totalIncome = money(totals.income + sourcesIncome)
    const totalBalance = money(totalIncome - totals.expenses)

    const saved = savingsSummary(savings, transactions, incomeSources, month)

    return {
      totals, budget, dailyBudget, safe, burn, catBreak, daily, habit, band, personality, weeks, today, thisWeek,
      totalIncome, totalBalance, sourcesIncome, saved,
    }
  }, [transactions, categories, budgets, month, profile, preferences.weekStartsOn, incomeSources, savings])

  const { totals, totalIncome, totalBalance, budget, dailyBudget, safe, burn, catBreak, daily, habit, band, personality, weeks, today, thisWeek, saved } = view

  const debtSummary = useMemo(() => {
    let owedToMe = 0
    let iOwe = 0
    let pendingCount = 0
    for (const d of debts) {
      if (d.status === 'pending') {
        pendingCount++
        if (d.type === 'lent') owedToMe += d.amount
        else iOwe += d.amount
      }
    }
    return {
      owedToMe,
      iOwe,
      net: owedToMe - iOwe,
      count: pendingCount,
    }
  }, [debts])

  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time))
        .slice(0, 6),
    [transactions],
  )
  const unreadInsights = insights.filter((i) => !i.read).slice(0, 3)
  const topCat = catBreak.slice(0, 3)

  const hasData = totals.expenses > 0 || totals.income > 0 || incomeSources.length > 0

  // ----- empty state: fresh app without data -----
  if (!hasData && transactions.length === 0) {
    return (
      <div className="animate-fade-up">
        <Header profile={profile?.name} personality={personality} />
        <Card className="mt-6">
          <EmptyState
            icon={<Sparkles size={24} />}
            title="Welcome to Fiscora"
            message="This is your money companion. Add your first expense or your pocket money and the whole dashboard lights up."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" onClick={() => navigate('/add?type=expense')} className="btn-primary">
                  <Plus size={16} /> Add expense
                </button>
                <button type="button" onClick={() => navigate('/add?type=income')} className="btn-ghost">
                  <Wallet size={16} /> Add income
                </button>
              </div>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <Header profile={profile?.name} personality={personality} />

      {/* One-tap quick log — the fastest way to keep money tracked */}
      <QuickLog />

      {/* Weekly nudge — the reason to come back */}
      <WeeklyNudge />

      {/* Balance hero */}
      <div>
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] p-5 shadow-card sm:p-6 glass">
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full opacity-30 blur-3xl"
            style={{ background: 'rgb(var(--accent))' }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-10 h-52 w-52 rounded-full opacity-20 blur-3xl"
            style={{ background: 'rgb(139 92 246)' }}
          />
          <div className="relative">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="stat-label">Balance this month</span>
                <div className="mt-1 font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-slate-50 tnum">
                  <Counter value={totalBalance} currency={cur} />
                </div>
                <div className="mt-1 text-2xs sm:text-xs text-slate-500">
                  {monthLabel(month)} · {profile?.name ?? 'you'} {profile?.campus ? `· ${profile.campus}` : ''}
                </div>
              </div>
              <div className="flex flex-col items-center shrink-0 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">Habit</span>
                <span className="font-display text-2xl sm:text-3xl font-bold text-accent tnum">{habit.score}</span>
                <span className="text-[11px] font-medium text-slate-400">{band.label}</span>
              </div>
            </div>

            <div className="mt-4 sm:mt-5 grid grid-cols-3 gap-2 sm:gap-3 border-t border-white/[0.06] pt-3.5 sm:pt-4">
              <Stat label="Income" value={<Counter value={totalIncome} currency={cur} />} tone="positive" />
              <Stat label="Spent" value={<Counter value={totals.expenses} currency={cur} />} tone="negative" />
              <Stat label="Daily pace" value={formatMoney(dailyBudget, cur)} tone="muted" />
            </div>
          </div>
        </div>
      </div>

      {/* Safe to spend */}
      <div>
        <div
          onClick={() => navigate('/burnout')}
          className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 overflow-hidden rounded-2xl border border-white/[0.06] p-4 shadow-card sm:p-5 glass cursor-pointer hover:border-accent/30 transition-all group"
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-20 blur-3xl" style={{ background: 'rgb(var(--accent))' }} />
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="relative flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/30 glow-behind"
            >
              <ShieldCheck size={22} />
            </div>
            <div className="relative min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="font-display text-sm sm:text-base font-semibold tracking-tight text-slate-100">
                  Safe to spend today
                </span>
                {burn ? (
                  <span className="chip border border-rose-500/20 bg-rose-500/10 text-rose-300 text-[10px]">
                    <Flame size={11} /> budget out {burn}
                  </span>
                ) : (
                  <span className="chip border border-accent/20 bg-accent/10 text-accent text-[10px]">
                    <Sparkles size={11} /> runway on track
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs sm:text-sm text-slate-400 tnum flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span>{formatMoney(safe, cur)} left after today</span>
                <span>·</span>
                <span className="text-accent group-hover:underline inline-flex items-center gap-0.5 whitespace-nowrap">
                  Live runway forecast <ChevronRight size={12} />
                </span>
              </div>
            </div>
          </div>
          <div className="relative flex items-center justify-between sm:block w-full sm:w-auto pl-14 sm:pl-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-white/[0.05]">
            <span className="text-[11px] font-medium text-slate-500 sm:hidden">Daily limit</span>
            <div className="font-display text-xl sm:text-2xl font-bold text-accent tnum">
              <Counter value={safe} currency={cur} />
            </div>
          </div>
        </div>
      </div>

      {/* Savings & Peer Splits */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Savings this month */}
        <Card className="p-4 sm:p-5">
          <SectionTitle
            action={
              <div className="flex items-center gap-2">
                <button onClick={() => setShowAddSavings(true)} className="flex items-center gap-1 text-2xs font-semibold text-accent hover:brightness-125">
                  <Plus size={13} /> Add
                </button>
                <button onClick={() => navigate('/savings')} className="flex items-center gap-0.5 text-2xs font-semibold text-slate-500 hover:text-slate-300">
                  Manage <ChevronRight size={13} />
                </button>
              </div>
            }
          >
            <span className="flex items-center gap-2"><Coins size={14} className="text-accent" /> Savings this month</span>
          </SectionTitle>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-slate-100 tnum">{formatMoney(saved.total, cur)}</span>
            <span className="text-sm text-slate-500">saved</span>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Put in this month
              </span>
              <span className="font-medium text-slate-200 tnum">{formatMoney(saved.manual, cur)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                Saved from last month
              </span>
              <span className="font-medium text-slate-200 tnum">{formatMoney(saved.rollover, cur)}</span>
            </div>
          </div>
        </Card>

        {/* Peer Debts & Splits */}
        <Card className="p-4 sm:p-5">
          <SectionTitle
            action={
              <div className="flex items-center gap-2">
                <button onClick={() => navigate('/debts')} className="flex items-center gap-1 text-2xs font-semibold text-accent hover:brightness-125">
                  <Plus size={13} /> Split
                </button>
                <button onClick={() => navigate('/debts')} className="flex items-center gap-0.5 text-2xs font-semibold text-slate-500 hover:text-slate-300">
                  Track <ChevronRight size={13} />
                </button>
              </div>
            }
          >
            <span className="flex items-center gap-2"><Users size={14} className="text-accent" /> Peer Debts & Splits</span>
          </SectionTitle>
          <div className="mt-4 flex items-baseline justify-between">
            <span
              className={cx(
                'font-display text-2xl font-bold tnum',
                debtSummary.net > 0 ? 'text-emerald-400' : debtSummary.net < 0 ? 'text-amber-400' : 'text-slate-100'
              )}
            >
              {debtSummary.net > 0 ? `+${formatMoney(debtSummary.net, cur)}` : debtSummary.net < 0 ? `-${formatMoney(Math.abs(debtSummary.net), cur)}` : formatMoney(0, cur)}
            </span>
            <span className="text-sm text-slate-500">
              {debtSummary.net > 0 ? 'owed to you' : debtSummary.net < 0 ? 'you owe' : 'all square'}
            </span>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Friends owe you
              </span>
              <span className="font-medium text-slate-200 tnum">{formatMoney(debtSummary.owedToMe, cur)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                You owe friends
              </span>
              <span className="font-medium text-slate-200 tnum">{formatMoney(debtSummary.iOwe, cur)}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Budget + quick stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <SectionTitle
            action={
              <button onClick={() => navigate('/settings')} className="text-2xs font-semibold text-slate-500 hover:text-slate-300">
                Manage
              </button>
            }
          >
            <span className="flex items-center gap-2"><Wallet size={14} className="text-accent" /> Monthly budget</span>
          </SectionTitle>
          <div className="mt-4">
            <div className="flex items-baseline justify-between">
              <span className="font-display text-2xl font-bold text-slate-100 tnum">{formatMoney(totals.expenses, cur)}</span>
              <span className="text-sm text-slate-500 tnum">of {formatMoney(budget, cur)}</span>
            </div>
            <ProgressBar value={totals.expenses} max={budget} className="mt-3" height={10} />
            <div className="mt-3 flex items-center justify-between text-2xs text-slate-500">
              <span>{budget > 0 ? Math.min(100, Math.round((totals.expenses / budget) * 100)) : 0}% used</span>
              <span className="tnum">{formatMoney(Math.max(0, budget - totals.expenses), cur)} left</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.05] pt-4">
            <MiniStat label="Today" value={formatMoney(today, cur)} tone={today > dailyBudget ? 'neg' : 'ok'} />
            <MiniStat label="This week" value={formatMoney(thisWeek, cur)} />
            <MiniStat label="This month" value={formatMoney(totals.expenses, cur)} />
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <SectionTitle
            action={
              <button onClick={() => navigate('/insights')} className="text-2xs font-semibold text-slate-500 hover:text-slate-300">
                Details
              </button>
            }
          >
            <span className="flex items-center gap-2"><TrendingUp size={14} className="text-accent" /> {monthLabel(month)}</span>
          </SectionTitle>
          <div className="mt-4">
            <SpendAreaChart data={daily} currency={cur} height={150} />
          </div>
          <div className="mt-3 flex items-center justify-between text-2xs text-slate-500">
            <span>Daily spend trend</span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: 'rgb(var(--accent))' }} /> per day
            </span>
          </div>
        </Card>
      </div>

      {/* Weekly rhythm + category mix */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="flex flex-col p-4 sm:p-5">
          <SectionTitle>
            <span className="flex items-center gap-2"><CalendarDays size={14} className="text-accent" /> Weekly rhythm</span>
          </SectionTitle>
          <div className="mt-3 flex-1 min-h-[120px]">
            <WeeklyBars data={weeks} currency={cur} />
          </div>
        </Card>
        <Card className="flex flex-col p-4 sm:p-5">
          <SectionTitle action={topCat.length > 0 ? <span className="text-2xs text-slate-500">{topCat.length} categories</span> : null}>
            <span className="flex items-center gap-2"><Wallet size={14} className="text-accent" /> Where it went</span>
          </SectionTitle>
          {catBreak.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Nothing spent yet this month.</p>
          ) : (
            <div className="mt-3">
              <CategoryDonut
                data={catBreak.slice(0, 6).map((c) => ({ name: c.category.name, value: c.amount, color: c.category.color }))}
                currency={cur}
                centerLabel="spent"
                centerValue={formatMoney(totals.expenses, cur)}
              />
              <div className="mt-2 flex flex-col gap-1.5">
                {topCat.map((c) => (
                  <div key={c.category.id} className="flex items-center gap-2.5 text-sm">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.category.color }} />
                    <span className="min-w-0 flex-1 truncate text-slate-400">{c.category.name}</span>
                    <span className="text-slate-500 text-2xs tnum">{c.pct}%</span>
                    <span className="w-16 text-right font-medium text-slate-200 tnum">{formatMoney(c.amount, cur)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Insights strip */}
      {unreadInsights.length > 0 && (
        <Card className="p-4 sm:p-5">
          <SectionTitle action={<button onClick={() => navigate('/insights')} className="text-2xs font-semibold text-accent hover:brightness-125">See all</button>}>
            <span className="flex items-center gap-2"><Lightbulb size={14} className="text-accent" /> Coach notes</span>
          </SectionTitle>
          <div className="mt-3 flex flex-col gap-2.5">
            {unreadInsights.map((ins) => (
              <div key={ins.id} className="flex items-start gap-3 rounded-xl bg-white/[0.03] p-3">
                <span
                  className={cx(
                    'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                    ins.kind === 'warning' && 'bg-rose-500/12 text-rose-300',
                    ins.kind === 'positive' && 'bg-emerald-500/12 text-emerald-300',
                    ins.kind === 'suggestion' && 'bg-sky-500/12 text-sky-300',
                    ins.kind === 'info' && 'bg-accent/12 text-accent',
                  )}
                >
                  {ins.kind === 'warning' ? <Info size={14} /> : <Sparkles size={14} />}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-200">{ins.title}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-400">{ins.message}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recent transactions */}
      <Card className="p-4 sm:p-5">
        <SectionTitle
          action={
            <button
              onClick={() => navigate('/transactions')}
              className="flex items-center gap-0.5 text-2xs font-semibold text-accent hover:brightness-125"
            >
              View all <ChevronRight size={13} />
            </button>
          }
        >
          Recent activity
        </SectionTitle>
        {recent.length === 0 ? (
          <EmptyState
            icon={<ArrowDownRight size={22} />}
            title="No transactions yet"
            message="Add your first expense to see your money story take shape."
            action={
              <button type="button" onClick={() => navigate('/add?type=expense')} className="btn-primary">
                <Plus size={16} /> Add expense
              </button>
            }
          />
        ) : (
          <div className="mt-2 flex flex-col">
            {recent.map((t) => (
              <TransactionItem
                key={t.id}
                transaction={t}
                category={categories.find((c) => c.id === t.categoryId)}
                currency={cur}
                onClick={() => navigate(`/transactions?focus=${t.id}`)}
              />
            ))}
          </div>
        )}
      </Card>

      {/* Habit mini */}
      {transactions.filter((t) => t.date.slice(0, 7) === month).length === 0 ? (
        <Card
          className="flex items-center gap-4 p-4 sm:p-5 cursor-pointer"
          onClick={() => navigate('/add?type=expense')}
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20">
            <Sparkles size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-display text-base font-semibold tracking-tight text-slate-100">Build your habit</span>
            <p className="mt-0.5 text-sm leading-relaxed text-slate-500">Log a few expenses and Fiscora will start scoring your financial habits.</p>
          </div>
          <button type="button" className="btn-subtle shrink-0 text-2xs">
            Start
          </button>
        </Card>
      ) : (
        <Card className="flex items-center gap-4 p-4 sm:p-5">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <svg viewBox="0 0 40 40" className="h-14 w-14 -rotate-90">
              <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
              <circle
                cx="20"
                cy="20"
                r="16"
                fill="none"
                stroke="rgb(var(--accent))"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={`${(habit.score / 100) * 100.5} 100.5`}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute font-display text-sm font-bold text-slate-100 tnum">{habit.score}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-semibold tracking-tight text-slate-100">Habit score</span>
              <span className="chip border border-white/[0.06] bg-white/[0.04] text-slate-400">{band.label}</span>
            </div>
            <div className="mt-0.5 text-sm leading-relaxed text-slate-400">{band.blurb}</div>
          </div>
          <button type="button" onClick={() => navigate('/insights')} className="btn-subtle shrink-0 text-2xs">
            Details
          </button>
        </Card>
      )}

      {/* Income sources strip */}
      {incomeSources.length > 0 && (
        <Card className="p-4 sm:p-5">
          <SectionTitle action={<button onClick={() => navigate('/settings')} className="text-2xs font-semibold text-slate-500 hover:text-slate-300">Manage</button>}>
            <span className="flex items-center gap-2"><ArrowUpRight size={14} className="text-accent" /> Income</span>
          </SectionTitle>
          <div className="mt-2 flex flex-col gap-2">
            {incomeSources.slice(0, 3).map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-200">{s.name}</div>
                  <div className="text-2xs capitalize text-slate-500">{s.frequency}</div>
                </div>
                <span className="font-display font-semibold text-emerald-400 tnum">+{formatMoney(s.amount, cur)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <AddSavingsSheet open={showAddSavings} onClose={() => setShowAddSavings(false)} />
    </div>
  )
}

function Header({ profile, personality }: { profile?: string; personality: { iconKey: string; title: string } }) {
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="text-2xs font-semibold uppercase tracking-[0.16em] text-slate-500">{greeting}</div>
        <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-50">
          {profile ? `${profile}, ` : ''}let’s look at your money
        </h1>
      </div>
      <div className="chip border border-white/[0.07] bg-white/[0.04] flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-300">
        <PersonalityIcon iconKey={personality.iconKey} size={13} className="text-slate-500" />
        {personality.title.replace('The ', '')}
      </div>
    </div>
  )
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'neg' }) {
  return (
    <div className="flex flex-col">
      <span className="text-2xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <span className={cx('mt-0.5 font-display text-sm font-semibold tnum', tone === 'neg' ? 'text-rose-300' : tone === 'ok' ? 'text-emerald-300' : 'text-slate-200')}>
        {value}
      </span>
    </div>
  )
}
