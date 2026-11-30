import type { Category, ID } from '../types'
import { uid } from '../utils/id'

// ---------------------------------------------------------------------------
// Built-in student-focused categories. Each carries a lucide icon key, a brand
// colour and sensible subcategories so the tracker feels purpose-built for
// campus life from the very first launch.
// ---------------------------------------------------------------------------

interface CategorySeed {
  name: string
  icon: string
  color: string
  type: Category['type']
  subcategories: string[]
  defaultBudget?: number
}

export const CATEGORY_SEEDS: CategorySeed[] = [
  {
    name: 'Food',
    icon: 'utensils',
    color: '#FB923C',
    type: 'expense',
    defaultBudget: 2500,
    subcategories: ['Mess', 'Restaurant', 'Zomato', 'Swiggy', 'Coffee', 'Grocery'],
  },
  {
    name: 'Canteen',
    icon: 'coffee',
    color: '#FBBF24',
    type: 'expense',
    defaultBudget: 1500,
    subcategories: ['Breakfast', 'Lunch', 'Snacks', 'Chai'],
  },
  {
    name: 'Snacks',
    icon: 'cookie',
    color: '#FACC15',
    type: 'expense',
    defaultBudget: 800,
    subcategories: ['Chips', 'Chocolate', 'Biscuits', 'Cold drink', 'Juice'],
  },
  {
    name: 'Travel',
    icon: 'plane',
    color: '#38BDF8',
    type: 'expense',
    defaultBudget: 1800,
    subcategories: ['Home trip', 'Metro', 'Train', 'Auto', 'Cab', 'Bus'],
  },
  {
    name: 'Transport',
    icon: 'bus',
    color: '#60A5FA',
    type: 'expense',
    defaultBudget: 600,
    subcategories: ['Metro card', 'Bus pass', 'Auto', 'Cycle'],
  },
  {
    name: 'Stationery',
    icon: 'pen-line',
    color: '#A78BFA',
    type: 'expense',
    defaultBudget: 500,
    subcategories: ['Printouts', 'Notebooks', 'Pens', 'Exams'],
  },
  {
    name: 'Subscriptions',
    icon: 'repeat',
    color: '#F472B6',
    type: 'expense',
    defaultBudget: 900,
    subcategories: ['Spotify', 'Netflix', 'Prime', 'iCloud', 'Gym app', 'Courses'],
  },
  {
    name: 'Shopping',
    icon: 'shopping-bag',
    color: '#E879F9',
    type: 'expense',
    defaultBudget: 2000,
    subcategories: ['Clothes', 'Footwear', 'Accessories', 'Online', 'Mall'],
  },
  {
    name: 'Entertainment',
    icon: 'film',
    color: '#C084FC',
    type: 'expense',
    defaultBudget: 1200,
    subcategories: ['Movies', 'Games', 'Concert', 'Party', 'Outing'],
  },
  {
    name: 'College fees',
    icon: 'graduation-cap',
    color: '#2DD4BF',
    type: 'expense',
    subcategories: ['Exam fee', 'Semester fee', 'Sports fee', 'Library'],
  },
  {
    name: 'Hostel',
    icon: 'building-2',
    color: '#94A3B8',
    type: 'expense',
    subcategories: ['Mess bill', 'Laundry', 'Maintenance', 'Wi-Fi'],
  },
  {
    name: 'Rent',
    icon: 'home',
    color: '#CBD5E1',
    type: 'expense',
    subcategories: ['PG', 'Flat', 'Deposit'],
  },
  {
    name: 'Medical',
    icon: 'activity',
    color: '#F87171',
    type: 'expense',
    subcategories: ['Medicine', 'Doctor', 'Pharmacy'],
  },
  {
    name: 'Fitness',
    icon: 'dumbbell',
    color: '#4ADE80',
    type: 'expense',
    subcategories: ['Gym', 'Sports', 'Yoga'],
  },
  {
    name: 'Tech',
    icon: 'smartphone',
    color: '#22D3EE',
    type: 'expense',
    defaultBudget: 1500,
    subcategories: ['Mobile recharges', 'Data', 'Gadgets', 'Repairs'],
  },
  {
    name: 'Learning',
    icon: 'book-open',
    color: '#818CF8',
    type: 'expense',
    defaultBudget: 1000,
    subcategories: ['Books', 'Courses', 'Bootcamps', 'Webinars'],
  },
  {
    name: 'Misc',
    icon: 'shapes',
    color: '#9CA3AF',
    type: 'expense',
    subcategories: ['Gifts', 'Donation', 'Oops', 'Other'],
  },
  {
    name: 'Pocket money',
    icon: 'wallet',
    color: '#34D399',
    type: 'income',
    subcategories: ['Monthly', 'Weekly', 'From parents'],
  },
  {
    name: 'Freelance',
    icon: 'briefcase',
    color: '#4ADE80',
    type: 'income',
    subcategories: ['Project', 'Internship', 'Design', 'Code'],
  },
  {
    name: 'Gifts',
    icon: 'gift',
    color: '#FBBF24',
    type: 'income',
    subcategories: ['Birthday', 'Festival', 'Random'],
  },
  {
    name: 'Other income',
    icon: 'banknote',
    color: '#A3E635',
    type: 'income',
    subcategories: ['Scholarship', 'Refund', 'Stipend'],
  },
]

/** Generate the full default category set (fresh app / reset). */
export function createDefaultCategories(): Category[] {
  return CATEGORY_SEEDS.map((seed) => ({
    id: uid('cat-'),
    name: seed.name,
    icon: seed.icon,
    color: seed.color,
    type: seed.type,
    builtIn: true,
    subcategories: seed.subcategories,
    defaultBudget: seed.defaultBudget,
  }))
}

/** Icon registry keys (safe subset of lucide). */
export const CATEGORY_ICONS: Record<string, string> = {
  utensils: 'Utensils',
  coffee: 'Coffee',
  cookie: 'Cookie',
  plane: 'Plane',
  bus: 'Bus',
  'pen-line': 'PenLine',
  repeat: 'Repeat',
  'shopping-bag': 'ShoppingBag',
  film: 'Film',
  'graduation-cap': 'GraduationCap',
  'building-2': 'Building2',
  home: 'Home',
  activity: 'Activity',
  dumbbell: 'Dumbbell',
  smartphone: 'Smartphone',
  'book-open': 'BookOpen',
  shapes: 'Shapes',
  wallet: 'Wallet',
  briefcase: 'Briefcase',
  gift: 'Gift',
  banknote: 'Banknote',
  sparkles: 'Sparkles',
  target: 'Target',
  rocket: 'Rocket',
  trophy: 'Trophy',
  car: 'Car',
  camera: 'Camera',
  headphones: 'Headphones',
  music: 'Music',
  gamepad: 'Gamepad',
  globe: 'Globe',
  heart: 'Heart',
  star: 'Star',
  umbrella: 'Umbrella',
  'piggy-bank': 'PiggyBank',
  'coffee-2': 'Coffee',
  watch: 'Watch',
  bike: 'Bike',
  backpack: 'Backpack',
}

export const GOAL_ICON_KEYS = [
  'rocket',
  'piggy-bank',
  'trophy',
  'smartphone',
  'camera',
  'headphones',
  'gamepad',
  'graduation-cap',
  'car',
  'bike',
  'backpack',
  'gift',
  'heart',
  'plane',
  'target',
  'sparkles',
]

/** Resolve a category record for any id (fallback to a neutral misc). */
export function findCategory(categories: Category[], id: ID | undefined): Category | undefined {
  return categories.find((c) => c.id === id)
}
