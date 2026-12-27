import React from 'react'

interface State {
  hasError: boolean
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error('[Fiscora] Uncaught UI error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-ink-900 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-sm w-full rounded-3xl border border-white/10 bg-ink-950 p-6 text-center space-y-4 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-white">Something went wrong</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Fiscora hit an unexpected display error. Reloading usually clears it without losing your cloud-synced data.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary w-full py-2.5 text-sm"
            >
              Reload Fiscora
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
