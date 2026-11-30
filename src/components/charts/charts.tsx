import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney } from '../../utils/money'

// ---------------------------------------------------------------------------
// Dark, accent-driven chart primitives. Recharts is heavy; these wrappers
// centralise the theming so every screen gets the same calm visual language.
// ---------------------------------------------------------------------------

const ACCENT = 'rgb(var(--accent))'
const SOFT = 'rgb(var(--accent-soft))'
const GRID = 'rgba(255,255,255,0.05)'
const TICK = '#6b7686'

// Recharts passes loosely-typed props into content renderers; keeping the
// signature loose avoids brittle coupling to recharts' internal generics.
function ChartTooltip({ active, payload, label, currency }: Record<string, unknown>) {
  const list = Array.isArray(payload) ? (payload as { value?: number; payload?: { color?: string } }[]) : []
  if (!active || list.length === 0) return null
  return (
    <div className="rounded-xl border border-white/[0.08] bg-ink-750/95 px-3 py-2 text-xs shadow-card backdrop-blur-xl">
      {label ? <div className="mb-1 font-semibold text-slate-400">{String(label)}</div> : null}
      {list.map((p, i) => (
        <div key={i} className="flex items-center gap-2 py-0.5">
          <span className="h-2 w-2 rounded-full" style={{ background: p.payload?.color ?? ACCENT }} />
          <span className="font-display font-semibold text-slate-100 tnum">
            {formatMoney(p.value ?? 0, currency as string)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function SpendAreaChart({
  data,
  currency,
  height = 180,
}: {
  data: { date: string; amount: number; label: string }[]
  currency: string
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SOFT} stopOpacity={0.32} />
            <stop offset="100%" stopColor={SOFT} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis
          dataKey="label"
          tick={{ fill: TICK, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
          tickMargin={8}
        />
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Tooltip
          content={(props) => (
            <ChartTooltip {...props} currency={currency} label={props.label} />
          )}
          cursor={{ stroke: 'rgba(255,255,255,0.12)' }}
        />
        <Area
          type="monotone"
          dataKey="amount"
          stroke={SOFT}
          strokeWidth={2}
          fill="url(#spendFill)"
          dot={false}
          activeDot={{ r: 4, fill: SOFT, stroke: '#0E1319', strokeWidth: 2 }}
          animationDuration={600}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function CategoryDonut({
  data,
  currency,
  centerLabel,
  centerValue,
}: {
  data: { name: string; value: number; color: string }[]
  currency: string
  centerLabel?: string
  centerValue?: string
}) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const display = data.length > 0 ? data : [{ name: 'None', value: 1, color: '#2A3444' }]

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie
            data={display}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={82}
            paddingAngle={2}
            strokeWidth={0}
            animationDuration={600}
          >
            {display.map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold tracking-tight text-slate-100 tnum">
          {centerValue ?? formatMoney(total, currency)}
        </span>
        {centerLabel ? <span className="text-2xs text-slate-500">{centerLabel}</span> : null}
      </div>
    </div>
  )
}

export function WeekdayBars({
  data,
  currency,
}: {
  data: { label: string; amount: number; count: number }[]
  currency: string
}) {
  return (
    <ResponsiveContainer width="100%" height={150}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SOFT} stopOpacity={0.75} />
            <stop offset="100%" stopColor={ACCENT} stopOpacity={0.4} />
          </linearGradient>
          <linearGradient id="barFillLow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.18)" stopOpacity={1} />
            <stop offset="100%" stopColor="rgba(255,255,255,0.06)" stopOpacity={1} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{ fill: TICK, fontSize: 10 }} axisLine={false} tickLine={false} tickMargin={6} />
        <YAxis hide />
        <Tooltip
          content={(props) => <ChartTooltip {...props} currency={currency} label={props.label} />}
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
        />
        <Bar dataKey="amount" radius={[6, 6, 6, 6]} maxBarSize={28} animationDuration={600}>
          {data.map((d, i) => {
            const max = Math.max(...data.map((x) => x.amount), 1)
            const ratio = d.amount / max
            return <Cell key={i} fill={ratio > 0.15 ? 'url(#barFill)' : 'url(#barFillLow)'} />
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function WeeklyBars({
  data,
  currency,
}: {
  data: { label: string; amount: number }[]
  currency: string
}) {
  return (
    <ResponsiveContainer width="100%" height="100%" minHeight={120}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="weeklyBarFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SOFT} stopOpacity={0.8} />
            <stop offset="100%" stopColor={ACCENT} stopOpacity={0.35} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{ fill: TICK, fontSize: 10 }} axisLine={false} tickLine={false} tickMargin={6} />
        <YAxis hide />
        <Tooltip
          content={(props) => <ChartTooltip {...props} currency={currency} label={props.label} />}
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
        />
        <Bar dataKey="amount" fill="url(#weeklyBarFill)" radius={[6, 6, 6, 6]} maxBarSize={40} animationDuration={600} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export { ACCENT, SOFT, GRID }
