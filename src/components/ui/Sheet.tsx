import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cx } from './primitives'

// ---------------------------------------------------------------------------
// Sheet — a modal that slides up from the bottom on mobile and centres as a
// dialog on desktop. Used for the quick-add flow, filters, edits and confirm.
// Portalled to document.body so position: fixed always works relative to
// the viewport, regardless of parent transforms or scroll position.
// ---------------------------------------------------------------------------

export function Sheet({
  open,
  onClose,
  title,
  children,
  size = 'md',
  footer,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'full'
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const width = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', full: 'max-w-full' }[size]

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div
        className="absolute inset-0 bg-ink-950/75 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        className={cx(
          'relative z-10 flex w-full max-h-[92dvh] sm:max-h-[85dvh] flex-col overflow-hidden rounded-t-[28px] sm:rounded-3xl shadow-2xl glass-sheet transition-all',
          width,
        )}
      >
        {/* Native mobile drag handle */}
        <div className="flex w-full items-center justify-center pt-3 pb-1 sm:hidden" aria-hidden="true">
          <div className="h-1.5 w-12 rounded-full bg-white/25" />
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 sm:px-6 py-3 sm:py-4">
          <div className="min-w-0 font-display text-base font-semibold tracking-tight text-slate-100">
            {title}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-200 active:scale-95"
          >
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto touch-scroll px-5 sm:px-6 py-4 sm:py-5">{children}</div>
        {footer ? (
          <div
            className="border-t border-white/[0.06] px-5 sm:px-6 pt-4"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
          >
            {footer}
          </div>
        ) : (
          <div className="sm:hidden" style={{ height: 'env(safe-area-inset-bottom, 0px)' }} />
        )}
      </div>
    </div>,
    document.body,
  )
}
