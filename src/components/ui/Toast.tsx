import { create } from 'zustand'
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from './primitives'

// ---------------------------------------------------------------------------
// Tiny toast system — call toast('saved') anywhere; renders top-centre on
// desktop and above the bottom nav on mobile.
// ---------------------------------------------------------------------------

type ToastKind = 'success' | 'info' | 'warning'

interface ToastAction {
  label: string
  onClick: () => void
}

interface ToastEntry {
  id: number
  kind: ToastKind
  message: string
  action?: ToastAction
  duration?: number
}

interface ToastState {
  toasts: ToastEntry[]
  push: (message: string, kind?: ToastKind, opts?: { action?: ToastAction; duration?: number }) => void
  remove: (id: number) => void
}

let toastCounter = 0

export const useToast = create<ToastState>((set) => ({
  toasts: [],
  push: (message, kind = 'success', opts) => {
    const id = ++toastCounter
    set((s) => ({ toasts: [...s.toasts, { id, kind, message, action: opts?.action, duration: opts?.duration }] }))
    const duration = opts?.duration ?? 2600
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
      }, duration)
    }
  },
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

export function toast(message: string, kind: ToastKind = 'success', opts?: { action?: ToastAction; duration?: number }) {
  useToast.getState().push(message, kind, opts)
}

const icons: Record<ToastKind, ReactNode> = {
  success: <CheckCircle2 size={16} className="text-emerald-400" />,
  info: <Info size={16} className="text-sky-400" />,
  warning: <AlertTriangle size={16} className="text-amber-400" />,
}

export function ToastHost() {
  const { toasts, remove } = useToast()
  if (toasts.length === 0) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4 sm:top-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl border border-white/[0.08] bg-ink-750/95 px-3.5 py-2.5 text-sm text-slate-200 shadow-card backdrop-blur-xl animate-fade-up',
          )}
        >
          {icons[t.kind]}
          <span className="min-w-0">{t.message}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action?.onClick()
                remove(t.id)
              }}
              className="ml-1 shrink-0 rounded-lg bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent transition hover:bg-accent/25"
            >
              {t.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => remove(t.id)}
            aria-label="Dismiss"
            className="ml-1 text-slate-500 hover:text-slate-300"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
