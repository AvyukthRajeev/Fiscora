import React, { useState } from 'react'
import { Sparkles, Trophy, RotateCcw, ShieldCheck, Zap } from 'lucide-react'
import confetti from 'canvas-confetti'
import { playClickSound, playSuccessChime } from '../utils/audio'

interface PersonalityScannerProps {
  onOpenRedirect: () => void
}

const QUESTIONS = [
  {
    id: 1,
    question: 'When stipend or pocket money hits your account, what is your immediate reflex?',
    options: [
      { text: 'Order gourmet midnight delivery & celebrate like royalty', archetype: 'splurge' },
      { text: 'Immediately stash 20% into savings before touching anything', archetype: 'vault' },
      { text: 'Forget it even arrived until a friend asks for bill splits', archetype: 'zen' },
    ],
  },
  {
    id: 2,
    question: 'It is Friday night, 11:45 PM. Friends scream "Hostel Canteen run?":',
    options: [
      { text: '"I am officially broke... but count me in anyway, swipe UPI!"', archetype: 'splurge' },
      { text: '"I check my daily safe-to-spend limit; I have ₹180 left, let’s roll."', archetype: 'vault' },
      { text: '"I will just tag along and take a bite of yours."', archetype: 'zen' },
    ],
  },
  {
    id: 3,
    question: 'How do you currently know where your money went at month end?',
    options: [
      { text: '"I do not check my bank app. Opening it gives me heart palpitations."', archetype: 'splurge' },
      { text: '"Mental math that is inevitably 40% off reality."', archetype: 'zen' },
      { text: '"I track it obsessively or want a lightning-fast way to do it."', archetype: 'vault' },
    ],
  },
]

const ARCHETYPES: Record<string, { title: string; subtitle: string; trait: string; kryptonite: string; color: string; badge: string }> = {
  splurge: {
    title: 'The Midnight Philosopher 🍕',
    subtitle: 'Heart of gold, wallet on life support by the 17th.',
    trait: 'Generous friend, spontaneous adventurer.',
    kryptonite: 'Zomato 1 AM craving notifications & auto rides when late.',
    color: 'from-rose-500 to-amber-500',
    badge: 'SPLURGE ARCHETYPE',
  },
  vault: {
    title: 'The Stealth Strategist 🛡️',
    subtitle: 'Calculated, disciplined, and secretly stacking emergency reserves.',
    trait: 'Never panics on rent or exam fees; enjoys financial peace.',
    kryptonite: 'Analysis paralysis on spending even on basic self-care.',
    color: 'from-emerald-400 to-sky-400',
    badge: 'STRATEGIST ARCHETYPE',
  },
  zen: {
    title: 'The Zen Drifter 🍃',
    subtitle: 'Money comes, money goes, zero stress until the balance says ₹14.',
    trait: 'Easygoing, minimal material desires.',
    kryptonite: 'Recurring subscriptions you forgot to cancel 6 months ago.',
    color: 'from-violet-400 to-pink-400',
    badge: 'ZEN ARCHETYPE',
  },
}

export const PersonalityScanner: React.FC<PersonalityScannerProps> = ({ onOpenRedirect }) => {
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  const [result, setResult] = useState<string | null>(null)

  const handleSelectOption = (archetype: string) => {
    playClickSound()
    const nextAnswers = [...answers, archetype]
    setAnswers(nextAnswers)

    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep((prev) => prev + 1)
    } else {
      // Calculate archetype tally
      const counts: Record<string, number> = { splurge: 0, vault: 0, zen: 0 }
      nextAnswers.forEach((a) => counts[a] = (counts[a] || 0) + 1)
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
      setResult(top)
      playSuccessChime()
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
      })
    }
  }

  const handleRestart = () => {
    playClickSound()
    setCurrentStep(0)
    setAnswers([])
    setResult(null)
  }

  const persona = result ? ARCHETYPES[result] : null

  return (
    <section className="py-24 relative bg-ink-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-glow mb-4 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>30-SECOND FINANCIAL PSYCHOLOGY DIAGNOSTIC</span>
          </div>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight mb-3">
            What is your student money archetype?
          </h2>
          <p className="text-slate-300 text-sm sm:text-base">
            Answer 3 unfiltered questions to diagnose your subconscious spending habits.
          </p>
        </div>

        <div className="glass-card p-6 sm:p-10 border border-white/10 shadow-2xl relative">
          {!result ? (
            <div>
              {/* Progress counter */}
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-6">
                <span>QUESTION {currentStep + 1} OF {QUESTIONS.length}</span>
                <span className="text-accent">{Math.round(((currentStep + 1) / QUESTIONS.length) * 100)}% COMPLETE</span>
              </div>

              {/* Step indicator bar */}
              <div className="w-full h-1.5 rounded-full bg-ink-900 mb-8 overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${((currentStep + 1) / QUESTIONS.length) * 100}%` }}
                />
              </div>

              {/* Question Text */}
              <h3 className="font-display font-bold text-xl sm:text-2xl text-white mb-6">
                {QUESTIONS[currentStep].question}
              </h3>

              {/* Options */}
              <div className="space-y-3">
                {QUESTIONS[currentStep].options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelectOption(opt.archetype)}
                    className="w-full p-4 sm:p-5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-accent/40 text-left transition-all text-sm sm:text-base text-slate-200 hover:text-white cursor-pointer group flex items-center justify-between"
                  >
                    <span>{opt.text}</span>
                    <span className="w-6 h-6 rounded-full border border-white/20 group-hover:border-accent group-hover:bg-accent/20 flex items-center justify-center shrink-0 ml-4">
                      <span className="w-2 h-2 rounded-full bg-transparent group-hover:bg-accent" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Result Holographic Card */
            <div className="text-center py-4">
              <div className="inline-block px-3 py-1 rounded-full bg-accent/20 border border-accent/40 text-accent text-xs font-mono font-bold uppercase mb-4 tracking-widest">
                {persona?.badge}
              </div>

              <h3 className="font-display font-black text-3xl sm:text-4xl text-white mb-2">
                {persona?.title}
              </h3>
              <p className="text-slate-300 text-base max-w-lg mx-auto mb-8">
                {persona?.subtitle}
              </p>

              {/* Trait & Kryptonite breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto mb-8 text-left text-xs sm:text-sm">
                <div className="p-4 rounded-xl bg-ink-900/90 border border-white/10">
                  <div className="font-mono text-emerald-400 font-bold mb-1 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" /> SUPERPOWER
                  </div>
                  <p className="text-slate-300">{persona?.trait}</p>
                </div>
                <div className="p-4 rounded-xl bg-ink-900/90 border border-white/10">
                  <div className="font-mono text-rose-400 font-bold mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> WATCH OUT FOR
                  </div>
                  <p className="text-slate-300">{persona?.kryptonite}</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
                <button
                  onClick={() => {
                    playClickSound()
                    onOpenRedirect()
                  }}
                  className="w-full sm:w-auto btn-accent px-8 py-3.5 rounded-2xl text-xs sm:text-sm font-display flex items-center justify-center gap-2 cursor-pointer shadow-glow"
                >
                  <Zap className="w-4 h-4 fill-ink-950" />
                  <span>Build Habits for Your Archetype</span>
                </button>
                <button
                  onClick={handleRestart}
                  className="w-full sm:w-auto btn-glass px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-display flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake Quiz</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
