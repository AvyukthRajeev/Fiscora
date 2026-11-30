import {
  Map,
  Scale,
  PiggyBank,
  Zap,
  Timer,
  type LucideIcon,
} from 'lucide-react'

const ICON_MAP: Record<string, LucideIcon> = {
  map: Map,
  scale: Scale,
  'piggy-bank': PiggyBank,
  zap: Zap,
  timer: Timer,
}

export function PersonalityIcon({ iconKey, size = 16, className }: { iconKey: string; size?: number; className?: string }) {
  const Icon = ICON_MAP[iconKey] ?? Timer
  return <Icon size={size} className={className} />
}
