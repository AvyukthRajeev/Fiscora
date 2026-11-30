import {
  Activity,
  Banknote,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Camera,
  Car,
  Coffee,
  Cookie,
  Dumbbell,
  Film,
  Gamepad,
  Gift,
  Globe,
  GraduationCap,
  Headphones,
  Heart,
  Home,
  Music,
  PenLine,
  PiggyBank,
  Pill,
  Plane,
  Repeat,
  Rocket,
  Shapes,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Target,
  Trophy,
  Umbrella,
  Utensils,
  Wallet,
  Watch,
  Backpack,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'

// ---------------------------------------------------------------------------
// Category icon registry — string keys from the data model map to Lucide icons.
// Adding a new icon here instantly makes it selectable in category settings.
// ---------------------------------------------------------------------------

const REGISTRY: Record<string, LucideIcon> = {
  activity: Activity,
  backpack: Backpack,
  banknote: Banknote,
  bike: Bike,
  'book-open': BookOpen,
  briefcase: Briefcase,
  'building-2': Building2,
  bus: Bus,
  camera: Camera,
  car: Car,
  coffee: Coffee,
  cookie: Cookie,
  dumbbell: Dumbbell,
  film: Film,
  gamepad: Gamepad,
  gift: Gift,
  globe: Globe,
  'graduation-cap': GraduationCap,
  headphones: Headphones,
  heart: Heart,
  home: Home,
  music: Music,
  'pen-line': PenLine,
  'piggy-bank': PiggyBank,
  pill: Pill,
  medicine: Pill,
  plane: Plane,
  repeat: Repeat,
  rocket: Rocket,
  shapes: Shapes,
  'shopping-bag': ShoppingBag,
  smartphone: Smartphone,
  sparkles: Sparkles,
  star: Star,
  target: Target,
  trophy: Trophy,
  umbrella: Umbrella,
  utensils: Utensils,
  wallet: Wallet,
  watch: Watch,
}

const FALLBACK: LucideIcon = Shapes

export interface CategoryIconProps {
  icon: string
  size?: number
  className?: string
  style?: React.CSSProperties
}

export function CategoryIcon({ icon, size = 18, className, style }: CategoryIconProps): ReactNode {
  const Icon = REGISTRY[icon] ?? FALLBACK
  return <Icon size={size} strokeWidth={2} className={className} style={style} aria-hidden="true" />
}

export function isIconKey(key: string): boolean {
  return Boolean(REGISTRY[key])
}

export const ALL_ICON_KEYS = Object.keys(REGISTRY)
