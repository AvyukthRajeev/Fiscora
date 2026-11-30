import { useState } from 'react'
import { useStore } from '../../store/useStore'
import { Sheet } from '../ui/Sheet'
import { AmountInput } from '../ui/AmountInput'
import { Pill } from '../ui/primitives'
import { toast } from '../ui/Toast'
import { formatMoney } from '../../utils/money'

// ---------------------------------------------------------------------------
// AddSavingsSheet — a shared "add money to savings" modal, used from both the
// Home dashboard and the Savings page. Logs a dated manual deposit into the
// savings ledger.
// ---------------------------------------------------------------------------

const QUICK_AMOUNTS = [100, 250, 500, 1000, 2000]

export function AddSavingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const preferences = useStore((s) => s.preferences)
  const addSavingsEntry = useStore((s) => s.addSavingsEntry)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const value = parseFloat(amount) || 0
  const cur = preferences.currency

  const submit = () => {
    if (value <= 0) return
    addSavingsEntry(value, note)
    toast('Added to savings')
    setAmount('')
    setNote('')
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add to savings"
      footer={
        <button
          type="button"
          disabled={value <= 0}
          onClick={submit}
          className="btn-primary w-full py-3.5 text-base"
        >
          Save {formatMoney(value, cur)}
        </button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((a) => (
            <Pill key={a} active={value === a} onClick={() => setAmount(String(a))}>
              {formatMoney(a, cur)}
            </Pill>
          ))}
        </div>
        <AmountInput value={amount} onChange={setAmount} currency={cur} autofocus />
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What’s this for? (optional)"
          className="input"
          maxLength={60}
        />
        <p className="text-2xs leading-relaxed text-slate-600">
          Logs a manual deposit in your savings ledger. Money you set aside now is what counts as “saved from last month” next month.
        </p>
      </div>
    </Sheet>
  )
}
