import React from 'react'
import { XCircle, CheckCircle2, Zap, ArrowRight, Skull, ShieldCheck } from 'lucide-react'

interface ComparisonSectionProps {
  onOpenRedirect: () => void
}

export const ComparisonSection: React.FC<ComparisonSectionProps> = ({ onOpenRedirect }) => {

  return (
    <section className="py-24 relative bg-ink-950 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full badge-glow mb-4 text-xs font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
            <span>THE PSYCHOLOGY OF STUDENT SURVIVAL</span>
          </div>
          <h2 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight mb-4">
            Two paths. Choose how your next month feels.
          </h2>
          <p className="text-slate-300 text-base sm:text-lg">
            Money anxiety isn’t caused by a lack of money — it’s caused by flying completely blind.
          </p>
        </div>

        {/* Side-by-side comparison grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {/* Without Fiscora */}
          <div className="p-5 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-rose-950/15 border border-rose-500/20 relative overflow-hidden backdrop-blur-xl flex flex-col justify-between">
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="flex items-center gap-2 text-rose-400 font-mono text-[11px] sm:text-xs font-bold uppercase mb-3 sm:mb-4 tracking-wider">
                <Skull className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> THE BLIND STUDENT LOOP
              </div>

              <h3 className="font-display font-black text-xl sm:text-3xl text-white mb-4 sm:mb-6">
                Without Fiscora
              </h3>

              <div className="space-y-4 sm:space-y-5">
                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                  <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">The Day 19 Mystery Crash:</strong>
                    Looking at your UPI balance with ₹112 left, desperately wondering which black hole swallowed the other ₹5,800.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                  <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Guilt-Ridden Hangouts:</strong>
                    Going out with friends while constantly checking your bank SMS, praying your transaction doesn’t fail at the counter.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                  <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">The Spreadsheet Abandonment:</strong>
                    Downloading heavy Excel sheets or bank apps full of credit card ads, using them for 2 days, and giving up forever.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-300">
                  <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Awkward Borrowing:</strong>
                    Having to beg roommates or parents for emergency cash 10 days before the month ends.
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-rose-500/20 text-[11px] sm:text-xs font-mono text-rose-300">
              Outcome: Constant low-grade anxiety & recurring broke weeks.
            </div>
          </div>

          {/* With Fiscora */}
          <div className="p-5 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-emerald-950/20 border border-accent/40 relative overflow-hidden backdrop-blur-xl flex flex-col justify-between shadow-glow">
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-accent/20 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="flex items-center gap-2 text-accent font-mono text-[11px] sm:text-xs font-bold uppercase mb-3 sm:mb-4 tracking-wider">
                <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-accent" /> THE FINANCIAL GODMODE
              </div>

              <h3 className="font-display font-black text-xl sm:text-3xl text-white mb-4 sm:mb-6">
                With Fiscora
              </h3>

              <div className="space-y-4 sm:space-y-5">
                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-accent shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Instant Safe-To-Spend Limit:</strong>
                    Open the app for 1 second: see &quot;₹340 safe today&quot;. Spend with zero guilt, zero guesswork, zero math.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-accent shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">2-Second Quick-Log:</strong>
                    Tap coffee or food preset, pocket phone, move on with your life. No passwords, no bank sync errors, works offline.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-accent shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Burnout Date Early Warning:</strong>
                    Know 2 weeks in advance if a weekend trip will impact your month-end runway so you can adjust before it happens.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs sm:text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-accent shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Stashed Dream Pots:</strong>
                    Quietly save ₹1,500 every month for concert tickets or tech gear without ever feeling broke or deprived.
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-accent/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <span className="text-[11px] sm:text-xs font-mono text-accent">Outcome: 100% financial calm.</span>
              <button
                onClick={() => {
                  onOpenRedirect()
                }}
                className="w-full sm:w-auto btn-accent px-5 py-2.5 rounded-xl text-xs font-display flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Upgrade to Godmode</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
