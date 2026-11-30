import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, GraduationCap, PartyPopper, SkipForward, Sparkles } from 'lucide-react'
import { useStore } from '../store/useStore'
import { cx } from '../components/ui/primitives'
import { Logo } from '../components/ui/Logo'
import { auth } from '../lib/firebase'
import { CURRENCIES } from '../types'
import type { AccentId } from '../types'

// ---------------------------------------------------------------------------
// Onboarding — a short, warm setup that builds a useful dashboard immediately.
// Full-screen 3D background with frosted glass card overlay.
// ---------------------------------------------------------------------------

const STEPS = ['welcome', 'currency', 'income', 'plan', 'goals', 'style', 'done'] as const

const ACCENTS: { id: AccentId; name: string; color: string }[] = [
  { id: 'emerald', name: 'Emerald', color: '#10B981' },
  { id: 'mint', name: 'Mint', color: '#2DD4BF' },
  { id: 'sky', name: 'Sky', color: '#38BDF8' },
  { id: 'violet', name: 'Violet', color: '#8B5BF6' },
  { id: 'rose', name: 'Rose', color: '#F472B6' },
  { id: 'amber', name: 'Amber', color: '#F5B944' },
]

const BUDGET_QUESTIONS = [
  { emoji: '🍜', label: 'Food & snacks' },
  { emoji: '🚌', label: 'Travel' },
  { emoji: '📱', label: 'Subscriptions' },
  { emoji: '🛍️', label: 'Shopping' },
  { emoji: '🎬', label: 'Entertainment' },
  { emoji: '📚', label: 'Learning' },
]

const AVATARS = ['🫶', '⚡', '🌱', '🦊', '🚀', '🍜']

export function Onboarding() {
  const completeOnboarding = useStore((s) => s.completeOnboarding)
  const skipOnboarding = useStore((s) => s.skipOnboarding)
  const preferences = useStore((s) => s.preferences)
  const updatePreferences = useStore((s) => s.updatePreferences)

  const [idx, setIdx] = useState(0)
  const step = STEPS[idx]

  const [name, setName] = useState(() => auth.currentUser?.displayName || '')
  const [avatar, setAvatar] = useState('🫶')
  const [campus, setCampus] = useState('')
  const [income, setIncome] = useState('')
  const [currency, setCurrency] = useState(preferences.currency)
  const [fixedExpenses, setFixedExpenses] = useState('')
  const [savingsGoal, setSavingsGoal] = useState('')
  const [mainCats, setMainCats] = useState<Set<string>>(new Set(BUDGET_QUESTIONS.map((b) => b.label)))
  const [accent, setAccent] = useState<AccentId>('emerald')
  const [coaching, setCoaching] = useState(true)

  const progress = ((idx + 1) / STEPS.length) * 100
  const canNext = useMemo(() => {
    if (step === 'welcome') return true
    if (step === 'income') return parseFloat(income) >= 0
    if (step === 'currency') return true
    if (step === 'plan') return true
    if (step === 'goals') return true
    if (step === 'style') return true
    return true
  }, [step, income])

  const next = () => {
    if (step === 'currency') updatePreferences({ currency })
    if (idx < STEPS.length - 1) setIdx(idx + 1)
    else finish()
  }

  const finish = () => {
    completeOnboarding(
      {
        name: name || 'Friend',
        avatarEmoji: avatar,
        campus: campus.trim() || null,
        monthlyIncome: parseFloat(income) || 0,
        expectedFixedExpenses: parseFloat(fixedExpenses) || 0,
        savingsGoalMonthly: parseFloat(savingsGoal) || 0,
      },
      { accentId: accent, coachingEnabled: coaching, currency },
    )
  }

  const toggleCat = (label: string) => {
    setMainCats((prev) => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Full-screen 3D background */}
      <iframe
        src="https://my.spline.design/reactiveorb-6AXCwS7t968JvycKBLXygE3D/"
        className="spline-bg"
        frameBorder="0"
        allow="autoplay"
      />

      {/* Onboarding content overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-5 lg:justify-start lg:pl-[12%]">
        <div className="pointer-events-auto flex h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/[0.08] shadow-card backdrop-blur-xl bg-black/40">

          {/* top bar */}
          <div className="shrink-0 px-6 pt-5">
            <div className="flex items-center justify-between">
              <Logo size="sm" subtitle="" />
              {idx < STEPS.length - 1 && (
                <button type="button" onClick={skipOnboarding} className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-300">
                  Skip <SkipForward size={13} />
                </button>
              )}
            </div>
            <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {/* body */}
          <div className="flex-1 overflow-y-auto touch-scroll px-6 py-6">
            <div className="animate-fade-up">
              {step === 'welcome' && (
                <>
                  <EmojiStep emoji="👋" title="Hey, welcome." sub="Fiscora is your pocket-money companion — track spending, build better habits, and make your allowance stretch." />
                  <div className="mt-8 flex flex-col gap-4">
                    <div>
                      <span className="label">What should we call you?</span>
                      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="input" autoFocus />
                    </div>
                    <div>
                      <span className="label">Pick a vibe</span>
                      <div className="flex gap-2">
                        {AVATARS.map((a) => (
                          <button key={a} type="button" onClick={() => setAvatar(a)} className={cx('flex h-12 w-12 items-center justify-center rounded-2xl border text-2xl transition-all', avatar === a ? 'border-accent/50 bg-accent/12' : 'border-white/[0.07] bg-ink-800/60 hover:border-white/[0.15]')}>
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="label">Campus / college (optional)</span>
                      <input value={campus} onChange={(e) => setCampus(e.target.value)} placeholder="e.g. IIIT Delhi" className="input" />
                    </div>
                  </div>
                </>
              )}

              {step === 'income' && (
                <>
                  <EmojiStep emoji="💸" title="How much pocket money?" sub="Your main monthly allowance or income. We'll use it to build your budget and safe-to-spend number." />
                  <div className="mt-8">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-2xl font-semibold text-slate-500">{currency}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={income}
                        onChange={(e) => setIncome(e.target.value)}
                        placeholder="8000"
                        autoFocus
                        className="w-full bg-transparent font-display text-5xl font-bold tracking-tight text-slate-50 outline-none placeholder:text-slate-700 tnum"
                      />
                    </div>
                    <div className="mt-3 h-px bg-white/[0.08]" />
                    <p className="mt-3 text-2xs text-slate-500">per month · comes from parents, scholarship or a side gig</p>
                  </div>
                </>
              )}

              {step === 'currency' && (
                <>
                  <EmojiStep emoji="💱" title="Pick your currency" sub="Choose the currency you use day-to-day. You can change this later in Settings." />
                  <div className="mt-8 grid grid-cols-4 gap-3">
                    {CURRENCIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCurrency(c)}
                        className={cx(
                          'flex flex-col items-center gap-1.5 rounded-2xl border px-3 py-4 text-sm font-medium transition-all',
                          currency === c
                            ? 'border-accent/50 bg-accent/15 text-slate-100'
                            : 'border-white/[0.07] bg-ink-800/60 text-slate-400 hover:border-white/[0.15]',
                        )}
                      >
                        <span className="text-2xl">{c}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 'plan' && (
                <>
                  <EmojiStep emoji="🧭" title="Your month, roughly" sub="Two quick numbers help Fiscora spot what matters. Rough is perfect." />
                  <div className="mt-8 flex flex-col gap-4">
                    <div>
                      <span className="label">Fixed costs per month</span>
                      <input type="number" inputMode="numeric" value={fixedExpenses} onChange={(e) => setFixedExpenses(e.target.value)} placeholder="2000 · rent, fees, mess…" className="input tnum text-lg" autoFocus />
                    </div>
                    <div>
                      <span className="label">Money you want to save</span>
                      <input type="number" inputMode="numeric" value={savingsGoal} onChange={(e) => setSavingsGoal(e.target.value)} placeholder="1500" className="input tnum text-lg" />
                    </div>
                  </div>
                </>
              )}

              {step === 'goals' && (
                <>
                  <EmojiStep emoji="🎯" title="Where does it usually go?" sub="Tap what sounds like you. This shapes your categories and the coach's attention. You can change anything later." />
                  <div className="mt-8 grid grid-cols-2 gap-2.5">
                    {BUDGET_QUESTIONS.map((b) => {
                      const active = mainCats.has(b.label)
                      return (
                        <button
                          key={b.label}
                          type="button"
                          onClick={() => toggleCat(b.label)}
                          className={cx(
                            'flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-medium transition-all',
                            active ? 'border-accent/40 bg-accent/10 text-slate-100' : 'border-white/[0.07] bg-ink-800/60 text-slate-400 hover:border-white/[0.15]',
                          )}
                        >
                          <span className="text-lg">{b.emoji}</span>
                          <span className="min-w-0 flex-1 text-left">{b.label}</span>
                          <span className={cx('flex h-5 w-5 items-center justify-center rounded-md border text-[10px]', active ? 'border-accent bg-accent text-ink-950' : 'border-white/[0.15]')}>
                            {active ? '✓' : ''}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}

              {step === 'style' && (
                <>
                  <EmojiStep emoji="🎨" title="Make it yours" sub="One accent colour, one vibe. Fiscora stays calm and dark — this is the pop of personality." />
                  <div className="mt-8 flex flex-col gap-6">
                    <div>
                      <span className="label">Accent colour</span>
                      <div className="flex flex-wrap gap-3">
                        {ACCENTS.map((a) => (
                          <button key={a.id} type="button" onClick={() => setAccent(a.id)} className="flex flex-col items-center gap-1.5">
                            <span
                              className={cx('flex h-11 w-11 items-center justify-center rounded-full transition-all', accent === a.id && 'ring-2 ring-white/70 ring-offset-2 ring-offset-ink-900')}
                              style={{ background: a.color }}
                            >
                              {accent === a.id && <span className="text-sm font-bold text-ink-950">✓</span>}
                            </span>
                            <span className={cx('text-2xs', accent === a.id ? 'text-slate-200' : 'text-slate-500')}>{a.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="label">Money coach</span>
                      <button
                        type="button"
                        onClick={() => setCoaching((v) => !v)}
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-ink-800/60 px-4 py-3.5 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/12 text-accent"><Sparkles size={16} /></span>
                          <div>
                            <div className="text-sm font-semibold text-slate-200">Gentle coaching tips</div>
                            <div className="text-2xs text-slate-500">Friendly nudges, never lectures.</div>
                          </div>
                        </div>
                        <span className={cx('flex h-6 w-11 items-center rounded-full transition-colors', coaching ? 'bg-accent' : 'bg-white/[0.12]')}>
                          <span className={cx('h-5 w-5 rounded-full bg-white shadow transition-all', coaching ? 'translate-x-[22px]' : 'translate-x-0.5')} />
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {step === 'done' && (
                <div className="flex flex-col items-center pt-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-accent/15 text-3xl ring-1 ring-accent/25 animate-scale-in">
                    <PartyPopper size={28} className="text-accent" />
                  </div>
                  <h2 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-50">
                    You're all set{name ? `, ${name}` : ''}
                  </h2>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-500">
                    Start by adding your first expense or income. Your data stays on your device and synced to your account.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-2xs text-slate-500">
                    <GraduationCap size={13} className="text-accent" />
                    Student-first · calm · private (stays on your device)
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* footer nav */}
          <div className="shrink-0 px-6 pt-4 pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))]">
            <div className="flex items-center gap-3">
              {idx > 0 && (
                <button type="button" onClick={() => setIdx(idx - 1)} aria-label="Back" className="btn-ghost h-[52px] w-14">
                  <ArrowLeft size={18} />
                </button>
              )}
              <button type="button" onClick={next} disabled={!canNext} className="btn-primary h-[52px] flex-1 text-base">
                {step === 'done' ? 'Start using Fiscora' : 'Continue'}
                {step !== 'done' && <ArrowRight size={18} />}
              </button>
            </div>
            {step === 'income' && (
              <button type="button" onClick={() => { setIncome('0'); next() }} className="mt-3 w-full text-center text-2xs font-semibold text-slate-500 hover:text-slate-300">
                I don't have a set allowance
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

function EmojiStep({ emoji, title, sub }: { emoji: string; title: string; sub: string }) {
  return (
    <div>
      <div className="text-4xl">{emoji}</div>
      <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-50">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">{sub}</p>
    </div>
  )
}
