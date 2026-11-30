import { Plus } from 'lucide-react'

// ---------------------------------------------------------------------------
// The Fiscora FAB — a glossy 3D orb docked above the bottom nav. It gently
// floats, and the whole orb pops toward the cursor. The fastest path to
// logging money, always in thumb reach.
// ---------------------------------------------------------------------------

export function FloatingAdd({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Add transaction"
      className="fab fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-2xl text-ink-950 sm:right-6"
    >
      <Plus size={26} strokeWidth={2.5} />
    </button>
  )
}
