import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Flame,
  Rocket,
  AlertTriangle,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Sliders,
  CheckCircle2,
  Calendar,
  Zap,
  ArrowRight,
  ChevronRight,
  PieChart,
  Compass,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { Card, SectionTitle, cx } from '../components/ui/primitives'
import { formatMoney } from '../utils/money'
import { monthKey, todayISO, daysInMonth, dayOfMonthIndex } from '../utils/date'
import {
  monthTotals,
  monthIncomeFromSources,
  dailySpendSeries,
  categoryBreakdown,
  safeToSpendToday,
  budgetUsage,
} from '../utils/analytics'
import { triggerHaptic } from '../utils/haptics'

export function BurnoutForecast() {
  const navigate = useNavigate()
  const transactions = useStore((s) => s.transactions)
  const incomeSources = useStore((s) => s.incomeSources)
  const budgets = useStore((s) => s.budgets)
  const categories = useStore((s) => s.categories)
  const profile = useStore((s) => s.profile)
  const preferences = useStore((s) => s.preferences)
  const setBudget = useStore((s) => s.setBudget)

  const month = monthKey(new Date())
  const today = todayISO()
  const totalDays = daysInMonth(month)
  const currentDayIndex = dayOfMonthIndex(today) // 0-indexed (e.g. 5 on Day 6)
  const currentDayNumber = currentDayIndex + 1
  const daysRemaining = Math.max(1, totalDays - currentDayNumber)
  const cur = preferences.currency

  // Compute Core Financial Runways
  const metrics = useMemo(() => {
    const totals = monthTotals(transactions, month)
    const sourcesIncome = monthIncomeFromSources(incomeSources, month)
    const totalIncome = totals.income + sourcesIncome

    const overallBudgetObj = budgetUsage(budgets, transactions, categories, month).find(
      (b) => b.category === null,
    )
    const availableFunds = totalIncome || profile?.monthlyIncome || 0
    let startingBudget = overallBudgetObj?.budget ?? availableFunds
    // If stored budget differs from available income by just rounding artifacts (< 30), normalize to availableFunds
    if (availableFunds > 0 && startingBudget > 0 && Math.abs(startingBudget - availableFunds) <= 30) {
      startingBudget = availableFunds
    }
    if (!startingBudget) startingBudget = 5000

    const totalSpent = totals.expenses
    const currentRemainingCash = Math.max(0, startingBudget - totalSpent)

    // Current daily burn velocity
    const daysElapsed = Math.max(1, currentDayNumber)
    const currentDailyVelocity = Math.round(totalSpent / daysElapsed)

    // Safe daily limit to last until month end
    const safeDaily = Math.round(safeToSpendToday(transactions, month, startingBudget))

    // Projected burnout date at current pace
    let burnoutDay: number | null = null
    let daysOfRunwayLeft = daysRemaining + 30 // Safe default well beyond month-end

    if (currentDailyVelocity > 0) {
      daysOfRunwayLeft = Math.floor(currentRemainingCash / currentDailyVelocity)
      burnoutDay = currentDayNumber + daysOfRunwayLeft
    }

    const calendarDaysRemaining = Math.max(0, totalDays - currentDayNumber)
    const willBurnoutBeforeMonthEnd = burnoutDay !== null && burnoutDay <= totalDays
    const projectedMonthEndBalance = Math.round(startingBudget - totalSpent - (currentDailyVelocity * calendarDaysRemaining))

    // Category burn velocity breakdown
    const catBreak = categoryBreakdown(transactions, categories, month, 'expense')
    const topDrainingCategories = catBreak.slice(0, 4).map((c) => ({
      ...c,
      dailyVelocity: Math.round(c.amount / daysElapsed),
    }))

    // Build day-by-day flight path series
    const dailySeries = dailySpendSeries(transactions, month)
    let runningSpend = 0
    const actualTrajectory: { day: number; balance: number }[] = []

    for (let d = 1; d <= currentDayNumber; d++) {
      const dayData = dailySeries[d - 1]
      runningSpend += dayData ? dayData.amount : 0
      actualTrajectory.push({
        day: d,
        balance: Math.max(0, startingBudget - runningSpend),
      })
    }

    // Projected trajectory through month end at current velocity
    const projectedTrajectory: { day: number; balance: number }[] = [
      actualTrajectory[actualTrajectory.length - 1] || { day: currentDayNumber, balance: currentRemainingCash },
    ]
    let projBalance = currentRemainingCash
    for (let d = currentDayNumber + 1; d <= totalDays; d++) {
      projBalance = Math.max(0, projBalance - currentDailyVelocity)
      projectedTrajectory.push({
        day: d,
        balance: projBalance,
      })
    }

    // Target linear glide path from start to end with 15% buffer
    const targetBuffer = Math.round(startingBudget * 0.15)
    const targetTrajectory: { day: number; balance: number }[] = []
    const linearDailyTarget = (startingBudget - targetBuffer) / totalDays
    for (let d = 1; d <= totalDays; d++) {
      targetTrajectory.push({
        day: d,
        balance: Math.max(0, startingBudget - (linearDailyTarget * d)),
      })
    }

    return {
      startingBudget,
      totalSpent,
      currentRemainingCash,
      currentDailyVelocity,
      safeDaily,
      burnoutDay,
      daysOfRunwayLeft,
      willBurnoutBeforeMonthEnd,
      projectedMonthEndBalance,
      topDrainingCategories,
      actualTrajectory,
      projectedTrajectory,
      targetTrajectory,
    }
  }, [transactions, incomeSources, budgets, categories, profile, month, currentDayNumber, totalDays, daysRemaining])

  // Interactive What-If Simulation State
  const [adjustment, setAdjustment] = useState(0) // Delta in daily spending (e.g. -50 to save 50/day)
  const [hoveredDay, setHoveredDay] = useState<number | null>(null)
  const [recalibratedToast, setRecalibratedToast] = useState(false)

  // Simulation calculations
  const simDailyVelocity = Math.max(0, metrics.currentDailyVelocity + adjustment)
  const simDaysOfRunway = simDailyVelocity > 0 ? Math.floor(metrics.currentRemainingCash / simDailyVelocity) : (daysRemaining + 30)
  const simBurnoutDay = currentDayNumber + simDaysOfRunway
  const simProjectedEndBalance = Math.round(metrics.currentRemainingCash - (simDailyVelocity * daysRemaining))

  const minSliderAdjustment = metrics.currentDailyVelocity > 20 ? -Math.min(metrics.currentDailyVelocity - 20, 200) : 0

  const runwayImpact = useMemo(() => {
    if (adjustment === 0) {
      return {
        label: metrics.currentDailyVelocity === 0 ? 'Baseline (Zero Burn)' : 'Baseline Runway',
        color: 'text-slate-300',
      }
    }
    if (simDailyVelocity === 0) {
      return {
        label: 'Zero Spend · Full Runway Retained 🚀',
        color: 'text-emerald-400',
      }
    }
    if (simDaysOfRunway < daysRemaining) {
      const daysEarly = daysRemaining - simDaysOfRunway
      return {
        label: `Exhausts Day ${simBurnoutDay} (${daysEarly}d before month-end) ⚠️`,
        color: 'text-rose-400',
      }
    }
    if (metrics.currentDailyVelocity > 0 && metrics.burnoutDay && metrics.burnoutDay <= totalDays) {
      const savedDays = Math.max(1, simDaysOfRunway - metrics.daysOfRunwayLeft)
      return {
        label: `Month-End Secured! (+${savedDays}d) 🚀`,
        color: 'text-emerald-400',
      }
    }
    return {
      label: `Month-End Safe (+${formatMoney(simProjectedEndBalance, cur)} surplus) 🚀`,
      color: 'text-emerald-400',
    }
  }, [adjustment, simDailyVelocity, simDaysOfRunway, daysRemaining, simBurnoutDay, simProjectedEndBalance, metrics, totalDays, cur])

  const handleApplyRecalibration = () => {
    triggerHaptic('medium')
    // Preserve full monthly baseline without rounding loss
    const targetBudget = Math.max(metrics.startingBudget, metrics.totalSpent + (metrics.safeDaily * daysRemaining))
    setBudget(month, null, targetBudget)
    setRecalibratedToast(true)
    setTimeout(() => setRecalibratedToast(false), 3500)
  }

  // SVG Chart geometry
  const chartWidth = 600
  const chartHeight = 220
  const paddingX = 40
  const paddingY = 25
  const graphWidth = chartWidth - paddingX * 2
  const graphHeight = chartHeight - paddingY * 2

  // Generate clean, evenly spaced Y-axis ticks without skipping integer thousands (e.g. 5k, 4k, 3k, 2k, 1k, 0)
  const chartMax = Math.max(1000, Math.ceil(metrics.startingBudget / 1000) * 1000)
  const tickCount = 5
  const tickStep = chartMax / tickCount
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => Math.round(chartMax - i * tickStep))

  const getX = (day: number) => paddingX + ((day - 1) / (totalDays - 1)) * graphWidth
  const getY = (bal: number) => paddingY + (1 - Math.max(0, bal) / chartMax) * graphHeight

  // Day milestones
  const glideDay = Math.round(totalDays * 0.75) // Day 23 of 30
  const glideBalance = Math.round(
    metrics.projectedTrajectory.find((p) => p.day === glideDay)?.balance ??
    metrics.actualTrajectory.find((p) => p.day === glideDay)?.balance ??
    metrics.currentRemainingCash
  )

  // SVG Path Strings
  const actualPathD = metrics.actualTrajectory.reduce(
    (acc, pt, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(pt.day)},${getY(pt.balance)}`,
    '',
  )

  const projectedPathD = metrics.projectedTrajectory.reduce(
    (acc, pt, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(pt.day)},${getY(pt.balance)}`,
    '',
  )

  const targetPathD = metrics.targetTrajectory.reduce(
    (acc, pt, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(pt.day)},${getY(pt.balance)}`,
    '',
  )

  // Hovered day data
  const hoveredPoint = hoveredDay
    ? hoveredDay <= currentDayNumber
      ? metrics.actualTrajectory.find((p) => p.day === hoveredDay)
      : metrics.projectedTrajectory.find((p) => p.day === hoveredDay)
    : null

  return (
    <div className="space-y-4 sm:space-y-6 pb-8">
      {/* Header with Live Sync Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2">
            <Flame className="w-5 h-5 sm:w-7 sm:h-7 text-accent shrink-0" />
            <span>Runway Forecast</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Live cash runway &amp; daily spend velocity
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/10 border border-accent/25 text-accent text-[11px] sm:text-xs font-mono">
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-accent animate-pulse" />
            <span>Live Synced</span>
          </div>
        </div>
      </div>

      {/* Recalibration Toast Notification */}
      {recalibratedToast && (
        <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-mono flex items-center justify-between shadow-glow animate-scale-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <strong>Daily Safe Limit Recalibrated!</strong> Safe allowance updated across all tabs and devices.
          </span>
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
        </div>
      )}

      {/* Primary Status Banner: Smooth Glide vs Cliff Warning */}
      <div
        className={cx(
          'p-4 sm:p-6 rounded-2xl sm:rounded-3xl border relative overflow-hidden shadow-card transition-all',
          metrics.willBurnoutBeforeMonthEnd
            ? 'bg-gradient-to-r from-rose-950/40 via-ink-950 to-rose-950/20 border-rose-500/30'
            : 'bg-gradient-to-r from-accent/15 via-ink-950 to-teal-950/20 border-accent/30',
        )}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0">
            <div
              className={cx(
                'w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 border shadow-lg',
                metrics.willBurnoutBeforeMonthEnd
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                  : 'bg-accent/20 text-accent border-accent/30',
              )}
            >
              {metrics.willBurnoutBeforeMonthEnd ? (
                <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
              ) : (
                <Rocket className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cx(
                    'text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap',
                    metrics.willBurnoutBeforeMonthEnd
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : 'bg-accent/20 text-accent border-accent/30',
                  )}
                >
                  {metrics.willBurnoutBeforeMonthEnd ? 'CLIFF WARNING' : 'SMOOTH GLIDE'}
                </span>
                <span className="text-slate-400 text-xs font-mono whitespace-nowrap">Day {currentDayNumber} of {totalDays}</span>
              </div>

              <h2 className="font-display text-lg sm:text-2xl font-bold text-white tracking-tight">
                {metrics.willBurnoutBeforeMonthEnd
                  ? `Funds projected to exhaust on Day ${metrics.burnoutDay} (${totalDays - metrics.burnoutDay!} days early)`
                  : `Runway extends past Day ${totalDays} with projected surplus`}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                {metrics.willBurnoutBeforeMonthEnd
                  ? `At your current rate of ${formatMoney(metrics.currentDailyVelocity, cur)}/day, your ${formatMoney(metrics.currentRemainingCash, cur)} balance will hit zero in ${metrics.daysOfRunwayLeft} days. Reduce daily burn to ${formatMoney(metrics.safeDaily, cur)} to glide safely to month-end.`
                  : `You are spending an average of ${formatMoney(metrics.currentDailyVelocity, cur)}/day against a safe limit of ${formatMoney(metrics.safeDaily, cur)}/day. You are on track for a +${formatMoney(metrics.projectedMonthEndBalance, cur)} surplus on Day ${totalDays}.`}
              </p>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between border-t md:border-t-0 border-white/10 pt-3 md:pt-0 shrink-0">
            <span className="text-[11px] font-mono text-slate-400 uppercase">Runway Remaining</span>
            <div
              className={cx(
                'font-display text-2xl sm:text-4xl font-black tnum',
                metrics.willBurnoutBeforeMonthEnd ? 'text-rose-400' : 'text-accent',
              )}
            >
              {metrics.daysOfRunwayLeft > 60 ? '60+ days' : `${metrics.daysOfRunwayLeft} Days`}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Quick Runway Telemetry Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-3.5 sm:p-5">
          <div className="text-[10px] sm:text-xs font-mono text-slate-400 flex items-center justify-between gap-1">
            <span className="truncate">DAILY BURN</span>
            <Flame size={13} className="text-rose-400 shrink-0" />
          </div>
          <div className="mt-1.5 font-display text-lg sm:text-2xl font-bold text-white tnum">
            {formatMoney(metrics.currentDailyVelocity, cur)}
            <span className="text-[11px] sm:text-xs font-normal text-slate-400">/d</span>
          </div>
          <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-400 truncate">
            Past {currentDayNumber} days
          </div>
        </Card>

        <Card className="p-3.5 sm:p-5">
          <div className="text-[10px] sm:text-xs font-mono text-slate-400 flex items-center justify-between gap-1">
            <span className="truncate">SAFE LIMIT</span>
            <ShieldCheck size={13} className="text-accent shrink-0" />
          </div>
          <div className="mt-1.5 font-display text-lg sm:text-2xl font-bold text-accent tnum">
            {formatMoney(metrics.safeDaily, cur)}
            <span className="text-[11px] sm:text-xs font-normal text-slate-400">/d</span>
          </div>
          <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-400 truncate">
            To last month-end
          </div>
        </Card>

        <Card className="p-3.5 sm:p-5">
          <div className="text-[10px] sm:text-xs font-mono text-slate-400 flex items-center justify-between gap-1">
            <span className="truncate">CLIFF DATE</span>
            <Calendar size={13} className="text-amber-400 shrink-0" />
          </div>
          <div className="mt-1.5 font-display text-lg sm:text-2xl font-bold text-white tnum">
            {metrics.willBurnoutBeforeMonthEnd ? `Day ${metrics.burnoutDay}` : `Day ${totalDays}+`}
          </div>
          <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-400 truncate">
            {metrics.willBurnoutBeforeMonthEnd ? 'Projected ₹0' : 'On track'}
          </div>
        </Card>

        <Card className="p-3.5 sm:p-5">
          <div className="text-[10px] sm:text-xs font-mono text-slate-400 flex items-center justify-between gap-1">
            <span className="truncate">MONTH-END</span>
            <Compass size={13} className="text-sky-400 shrink-0" />
          </div>
          <div
            className={cx(
              'mt-1.5 font-display text-lg sm:text-2xl font-bold tnum',
              metrics.projectedMonthEndBalance < 0 ? 'text-rose-400' : 'text-emerald-400',
            )}
          >
            {formatMoney(metrics.projectedMonthEndBalance, cur)}
          </div>
          <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-400 truncate">
            {metrics.projectedMonthEndBalance < 0 ? 'Deficit' : 'Surplus'}
          </div>
        </Card>
      </div>

      {/* Interactive Flight Path Canvas Chart */}
      <Card className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
        <SectionTitle
          action={
            <div className="flex items-center gap-3 text-[11px] sm:text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-full bg-accent" /> Actual
              </span>
              <span className="flex items-center gap-1.5">
                <span className={cx('w-2.5 h-1 rounded-full', metrics.willBurnoutBeforeMonthEnd ? 'bg-rose-400' : 'bg-sky-400')} /> Projected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-full bg-emerald-400 opacity-60" /> Target
              </span>
            </div>
          }
        >
          <div className="flex items-center gap-2">
            <Rocket size={15} className="text-accent shrink-0" />
            <span>Flight Path</span>
          </div>
        </SectionTitle>

        {/* Hover / Tap Readout */}
        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-slate-400">
            {hoveredDay ? (
              <>Day {hoveredDay} balance: <strong className="text-white">{formatMoney(hoveredPoint?.balance ?? 0, cur)}</strong></>
            ) : (
              'Hover or tap any day on the chart to inspect balance'
            )}
          </span>
          <span className="text-slate-500 whitespace-nowrap">Day 1 to {totalDays}</span>
        </div>

        {/* SVG Canvas */}
        <div className="relative w-full overflow-hidden bg-ink-950/80 rounded-2xl border border-white/5 p-2">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-auto overflow-visible select-none"
          >
            {/* Grid Horizontal Lines with Clean Even Ticks */}
            {yTicks.map((val) => {
              const y = getY(val)
              return (
                <g key={val}>
                  <line
                    x1={paddingX}
                    y1={y}
                    x2={chartWidth - paddingX}
                    y2={y}
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingX - 6}
                    y={y + 3}
                    textAnchor="end"
                    fill="rgba(255,255,255,0.3)"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    ₹{val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                  </text>
                </g>
              )
            })}

            {/* Zero Floor Critical Threshold */}
            <line
              x1={paddingX}
              y1={getY(0)}
              x2={chartWidth - paddingX}
              y2={getY(0)}
              stroke="#f43f5e"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              opacity="0.4"
            />
            <text
              x={chartWidth - paddingX + 4}
              y={getY(0) + 3}
              fill="#f43f5e"
              fontSize="8"
              fontFamily="monospace"
              opacity="0.7"
            >
              ₹0 Floor
            </text>

            {/* Target Ideal Glide Path */}
            <path
              d={targetPathD}
              fill="none"
              stroke="#10b981"
              strokeWidth="1.8"
              strokeDasharray="5 4"
              opacity="0.5"
            />

            {/* Projected Trajectory Path (Dashed) */}
            <path
              d={projectedPathD}
              fill="none"
              stroke={metrics.willBurnoutBeforeMonthEnd ? '#f43f5e' : '#38bdf8'}
              strokeWidth="2.5"
              strokeDasharray="5 3"
              opacity="0.85"
            />

            {/* Actual Recorded Spend Path (Solid) */}
            <path
              d={actualPathD}
              fill="none"
              stroke="rgb(var(--accent))"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Current Day Head Pin */}
            {metrics.actualTrajectory.length > 0 && (
              <g>
                <circle
                  cx={getX(currentDayNumber)}
                  cy={getY(metrics.currentRemainingCash)}
                  r="7"
                  fill="rgb(var(--accent))"
                  opacity="0.3"
                  className="animate-ping"
                />
                <circle
                  cx={getX(currentDayNumber)}
                  cy={getY(metrics.currentRemainingCash)}
                  r="4.5"
                  fill="rgb(var(--accent))"
                  stroke="#080B10"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* Projected Burnout Pin if before month end */}
            {metrics.burnoutDay && metrics.burnoutDay <= totalDays && (
              <g>
                <circle
                  cx={getX(metrics.burnoutDay)}
                  cy={getY(0)}
                  r="6"
                  fill="#f43f5e"
                  opacity="0.4"
                  className="animate-ping"
                />
                <circle
                  cx={getX(metrics.burnoutDay)}
                  cy={getY(0)}
                  r="4"
                  fill="#f43f5e"
                  stroke="#080B10"
                  strokeWidth="1.5"
                />
                <text
                  x={getX(metrics.burnoutDay)}
                  y={getY(0) - 10}
                  textAnchor="middle"
                  fill="#f43f5e"
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  Day {metrics.burnoutDay} 💀
                </text>
              </g>
            )}

        {/* Interactive Day Inspection Hitboxes (hover on desktop, tap on mobile) */}
            {Array.from({ length: totalDays }).map((_, i) => {
              const d = i + 1
              return (
                <rect
                  key={d}
                  x={getX(d) - 7}
                  y={paddingY}
                  width="14"
                  height={graphHeight}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDay(d)}
                  onMouseLeave={() => setHoveredDay(null)}
                  onClick={() => setHoveredDay((prev) => (prev === d ? null : d))}
                />
              )
            })}
          </svg>
        </div>

        {/* Day Milestone Markers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/5 text-center text-xs font-mono">
          <div className="p-2 rounded-xl bg-white/[0.02]">
            <div className="text-slate-500 text-[10px]">Day 1 (Start)</div>
            <div className="text-white font-bold">{formatMoney(metrics.startingBudget, cur)}</div>
          </div>
          <div className="p-2 rounded-xl bg-white/[0.02]">
            <div className="text-slate-500 text-[10px]">Day {currentDayNumber} (Today)</div>
            <div className="text-accent font-bold">{formatMoney(metrics.currentRemainingCash, cur)}</div>
          </div>
          <div className={cx(
            'p-2 rounded-xl border',
            metrics.willBurnoutBeforeMonthEnd ? 'bg-rose-500/10 border-rose-500/30' : 'bg-white/[0.02] border-white/5'
          )}>
            <div className={cx('text-[10px]', metrics.willBurnoutBeforeMonthEnd ? 'text-rose-400 font-bold' : 'text-slate-500')}>
              {metrics.willBurnoutBeforeMonthEnd ? `Day ${metrics.burnoutDay} (Burnout)` : `Day ${glideDay} (Glide)`}
            </div>
            <div className={cx('font-bold', metrics.willBurnoutBeforeMonthEnd ? 'text-rose-400' : 'text-slate-300')}>
              {metrics.willBurnoutBeforeMonthEnd ? '₹0 broke' : formatMoney(glideBalance, cur)}
            </div>
          </div>
          <div className={cx(
            'p-2 rounded-xl border',
            !metrics.willBurnoutBeforeMonthEnd ? 'bg-accent/15 border-accent/30 shadow-glow' : 'bg-white/[0.02] border-white/5'
          )}>
            <div className={cx('text-[10px]', !metrics.willBurnoutBeforeMonthEnd ? 'text-accent font-bold' : 'text-slate-500')}>
              Day {totalDays} (Arrival)
            </div>
            <div className={cx('font-bold', !metrics.willBurnoutBeforeMonthEnd ? 'text-accent' : 'text-slate-500')}>
              {metrics.projectedMonthEndBalance >= 0 ? `+${formatMoney(metrics.projectedMonthEndBalance, cur)}` : 'Deficit'}
            </div>
          </div>
        </div>
      </Card>

      {/* Interactive "What-If" Runway Recalibrator */}
      <Card className="p-5 sm:p-6 space-y-5 border border-white/10 bg-gradient-to-b from-white/[0.03] to-transparent">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SectionTitle>
            <div className="flex items-center gap-2">
              <Sliders size={16} className="text-accent" />
              <span>&quot;What-If&quot; Runway Velocity Recalibrator</span>
            </div>
          </SectionTitle>

          <button
            onClick={() => setAdjustment(0)}
            className="flex items-center gap-1 text-2xs font-mono text-slate-400 hover:text-white transition-colors cursor-pointer self-start sm:self-center"
          >
            <RotateCcw size={12} /> Reset to actual pace
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-300">
          Slide to test how adjusting daily habits immediately extends or shortens your month-end runway:
        </p>

        {/* Live Slider Widget */}
        <div className="space-y-3 p-4 rounded-2xl bg-ink-950 border border-white/10">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400">Simulated Daily Spend:</span>
            <span className="text-accent font-bold text-base">
              {formatMoney(simDailyVelocity, cur)}/day{' '}
              <span className="text-xs font-normal text-slate-400">
                ({adjustment >= 0 ? `+₹${adjustment}` : `-₹${Math.abs(adjustment)}`}/day)
              </span>
            </span>
          </div>

          <input
            type="range"
            min={minSliderAdjustment}
            max="300"
            step="10"
            value={adjustment}
            onChange={(e) => setAdjustment(Number(e.target.value))}
            className="w-full accent-accent cursor-pointer h-2 bg-white/10 rounded-lg"
          />

          {/* Quick Preset Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <button
              onClick={() => setAdjustment(metrics.currentDailyVelocity > 0 ? -40 : 0)}
              disabled={metrics.currentDailyVelocity === 0}
              className={cx(
                'px-3 py-1.5 rounded-xl text-xs font-mono border transition-all text-left',
                metrics.currentDailyVelocity === 0
                  ? 'opacity-40 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
                  : adjustment === -40
                  ? 'bg-accent/20 border-accent text-accent font-bold cursor-pointer'
                  : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300 cursor-pointer',
              )}
            >
              ☕ Skip 1 Chai (-₹40)
            </button>
            <button
              onClick={() => setAdjustment(metrics.currentDailyVelocity > 0 ? -80 : 0)}
              disabled={metrics.currentDailyVelocity === 0}
              className={cx(
                'px-3 py-1.5 rounded-xl text-xs font-mono border transition-all text-left',
                metrics.currentDailyVelocity === 0
                  ? 'opacity-40 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
                  : adjustment === -80
                  ? 'bg-accent/20 border-accent text-accent font-bold cursor-pointer'
                  : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300 cursor-pointer',
              )}
            >
              🥗 Cook Dinner (-₹80)
            </button>
            <button
              onClick={() => setAdjustment(100)}
              className={cx(
                'px-3 py-1.5 rounded-xl text-xs font-mono text-slate-300 border transition-all cursor-pointer text-left',
                adjustment === 100 ? 'bg-accent/20 border-accent text-accent font-bold' : 'bg-white/5 border-white/5 hover:bg-white/10',
              )}
            >
              🍔 Weekend Out (+₹100)
            </button>
            <button
              onClick={() => setAdjustment(200)}
              className={cx(
                'px-3 py-1.5 rounded-xl text-xs font-mono text-slate-300 border transition-all cursor-pointer text-left',
                adjustment === 200 ? 'bg-accent/20 border-accent text-accent font-bold' : 'bg-white/5 border-white/5 hover:bg-white/10',
              )}
            >
              🎉 Big Party (+₹200)
            </button>
          </div>
        </div>

        {/* Dynamic Simulation Result Card */}
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left">
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase">Runway Impact</div>
            <div className={cx('font-display text-sm sm:text-base font-bold mt-1', runwayImpact.color)}>
              {runwayImpact.label}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase">Projected End Balance</div>
            <div className={cx('font-display text-lg font-bold mt-1', simProjectedEndBalance >= 0 ? 'text-white' : 'text-rose-400')}>
              {formatMoney(simProjectedEndBalance, cur)}
            </div>
          </div>

          <div className="sm:text-right">
            <button
              onClick={handleApplyRecalibration}
              className="btn-primary w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-display inline-flex items-center justify-center gap-2 shadow-glow cursor-pointer"
            >
              <Zap size={14} className="fill-ink-950" />
              <span>Lock Safe Pace ({formatMoney(metrics.safeDaily, cur)})</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Category Drain Acceleration Audit */}
      <Card className="p-5 sm:p-6 space-y-4">
        <SectionTitle
          action={
            <button onClick={() => navigate('/insights')} className="flex items-center gap-1 text-2xs font-mono text-accent hover:underline">
              Full breakdown <ChevronRight size={12} />
            </button>
          }
        >
          <div className="flex items-center gap-2">
            <PieChart size={16} className="text-accent" />
            <span>Top Categories Accelerating Burn Velocity</span>
          </div>
        </SectionTitle>

        {metrics.topDrainingCategories.length === 0 ? (
          <div className="p-6 rounded-xl bg-ink-950/80 border border-white/5 text-center space-y-2">
            <Sparkles className="w-7 h-7 text-accent mx-auto opacity-80" />
            <div className="text-sm font-semibold text-white">Zero Spend Drain Recorded</div>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No expenses have been logged this month yet. Your cash velocity is resting comfortably at ₹0/day!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {metrics.topDrainingCategories.map((cat, i) => {
              const pctOfBurn = Math.round((cat.amount / Math.max(1, metrics.totalSpent)) * 100)
              return (
                <div
                  key={cat.category.id}
                  className="p-3.5 rounded-xl bg-ink-950/80 border border-white/5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-sm font-bold">
                      #{i + 1}
                    </div>
                    <div>
                      <div className="font-semibold text-xs text-white">{cat.category.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        Consuming {pctOfBurn}% of monthly spend
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-xs font-bold text-white tnum">
                      {formatMoney(cat.amount, cur)}
                    </div>
                    <div className="text-[10px] font-mono text-rose-400">
                      ~{formatMoney(cat.dailyVelocity, cur)}/day
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* Bottom CTA to return Home or Add Transaction */}
      <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5 text-xs font-mono text-slate-400">
        <button
          onClick={() => navigate('/')}
          className="hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
        >
          ← Return to Dashboard
        </button>
        <button
          onClick={() => navigate('/add')}
          className="text-accent hover:underline flex items-center gap-1 cursor-pointer font-bold"
        >
          Log an expense <ArrowRight size={12} />
        </button>
      </div>
    </div>
  )
}
