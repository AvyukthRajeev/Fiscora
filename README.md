<div align="center">

<img src="public/fiscora-mark.svg" alt="Fiscora Logo" width="76" height="76" />

# Fiscora

**Stop wondering where your pocket money disappeared by the 18th.**

A student-first finance tracker, runway forecaster, and money-habit companion — built for campus life, not 45-year-old mortgage brokers.

<p>
  <a href="https://fiscora-students.web.app"><strong>Launch Web App</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://fiscora-landing.web.app"><strong>Visit Landing Page</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="ANDROID_SETUP.md"><strong>Android Build Guide</strong></a>
</p>

![React](https://img.shields.io/badge/React-18-141b24?style=flat-square&logo=react&logoColor=34d399)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-141b24?style=flat-square&logo=typescript&logoColor=34d399)
![Vite](https://img.shields.io/badge/Vite-5.4-141b24?style=flat-square&logo=vite&logoColor=34d399)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-141b24?style=flat-square&logo=tailwindcss&logoColor=34d399)
![Firebase](https://img.shields.io/badge/Firebase-Hosting_%26_Firestore-141b24?style=flat-square&logo=firebase&logoColor=34d399)
![Capacitor](https://img.shields.io/badge/Capacitor-Android_Ready-141b24?style=flat-square&logo=capacitor&logoColor=34d399)

</div>

---

## Why Fiscora Exists

Most budgeting apps assume you have a salaried paycheck, three credit cards, and a spreadsheet hobby. When you're in college, money doesn't work like that — you get an allowance or stipend at the start of the month, split pizzas and autos with friends, grab ₹40 coffees between lectures, and suddenly wonder how you're broke with 12 days left.

**Fiscora** strips away the clutter and answers the only three questions that actually matter:
1. **How much can I safely spend *today*?**
2. **At my current pace, what exact day will I run out of money?**
3. **Who owes me for last night's split (and who do I owe)?**

No bank passwords. No ads. Works offline first, syncs across devices when you're online.

---

## Live Links

| Surface | URL | What's Inside |
| :--- | :--- | :--- |
| **Main Web App (PWA)** | [fiscora-students.web.app](https://fiscora-students.web.app) | Full tracker, runway forecaster, peer splits, insights, savings & goals |
| **Landing Page & Demo** | [fiscora-landing.web.app](https://fiscora-landing.web.app) | Interactive desktop/tablet/mobile simulator, burnout calculator & launch portal |

---

## Screenshots

### 1. The Landing Page & Interactive Simulator
Try logging an expense right on the hero card or test the full cross-platform simulator before even signing in.

<p align="center">
  <img src="docs/screenshots/landing-hero.png" alt="Fiscora Landing Page Hero" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/landing-showcase.png" alt="Fiscora Interactive App Showcase" width="100%" />
</p>

### 2. Main App — Dashboard
One-tap Quick Log presets, live **Safe-to-Spend Today** limit, Habit Score, monthly balance, and peer debt summary at a glance.

<p align="center">
  <img src="docs/screenshots/app-dashboard.png" alt="Fiscora Main Dashboard" width="100%" />
</p>

### 3. Live Burnout & Runway Forecast
Calculates your daily burn velocity and projects your exact month-end trajectory so you can course-correct *before* hitting ₹0.

<p align="center">
  <img src="docs/screenshots/app-burnout.png" alt="Fiscora Live Burnout Forecast" width="100%" />
</p>

### 4. Peer Debts & Splits
Keep track of who owes you for Uber rides, Domino's nights, or lab printouts — with quick **Settle**, **Nudge**, and **Pay UPI** actions.

<p align="center">
  <img src="docs/screenshots/app-debts.png" alt="Fiscora Debts and Splits" width="100%" />
</p>

---

## What's Packed Inside

- **One-Tap Quick Log**: Record a chai, snack, auto ride, or meal in under two seconds from the dashboard.
- **Safe-to-Spend Today**: Dynamically recalculates your daily allowance based on what's left and how many days remain in the month.
- **Live Burnout Forecast**: Projects your cliff date and lets you simulate spending adjustments on a 30-day flight path chart.
- **Habit Score & Money Personality**: Grades your consistency and gives you a candid personality profile (e.g., *Sometimes-Tracker*) with weekly nudges.
- **Peer Debts & Splits**: Track IOUs in both directions, filter by status, and settle up without awkwardness.
- **Savings Pots & Goals**: Separate your "don't touch this" stash from your everyday spending money.
- **Offline-First + Real-Time Cloud Sync**: Built on Zustand + `localStorage` with Workbox PWA caching, `BroadcastChannel` zero-latency tab sync, and Firebase Auth + Firestore cross-device sync.
- **Installable Everywhere**: Works as a desktop/mobile PWA and wraps cleanly into a native Android `.apk` via Capacitor 7.

---

## Repository Map

```text
fISCORA/
├── src/                      # Main Fiscora Web App (React + TypeScript)
│   ├── components/           # Charts, layout shell, quick-log, savings & UI primitives
│   ├── data/                 # Default categories and campus seed data
│   ├── hooks/                # Firebase Auth & app hooks
│   ├── lib/                  # Firebase & Firestore client setup
│   ├── pages/                # Home, Transactions, BurnoutForecast, Debts, Insights, Reports, Savings, Goals, Settings
│   ├── store/                # Zustand store with localStorage, BroadcastChannel & Firestore sync
│   └── utils/                # Analytics, habit scoring, currency conversion, haptics & formatting
├── landing/                  # Standalone Landing Page & Interactive Simulator (Vite + Tailwind)
│   └── src/components/       # Hero, InteractiveAppShowcase, BurnoutCalculator, StudentMoneyLessons, ComparisonSection
├── public/                   # PWA icons, SVG mark, redirects & version manifest
├── scripts/                  # Icon generation utility (sharp)
├── docs/screenshots/         # Screenshots used in this README
├── firebase.json             # Multi-target Firebase Hosting & Firestore rules config
├── firestore.rules           # Per-user Firestore security rules
├── capacitor.config.ts       # Native Android wrapper config (com.fiscora.app)
└── ANDROID_SETUP.md          # Step-by-step guide to build the Android APK/AAB
```

---

## Running Locally

### Prerequisites
- **Node.js 18+** and **npm**

### 1. Run the Main Web App
```bash
npm install
npm run dev
```
> Opens at `http://localhost:5173`.
> If you're connecting your own Firebase project, create a `.env` file with your `VITE_FIREBASE_*` keys before running.

### 2. Run the Landing Page
```bash
npm --prefix landing install
npm run landing:dev
```
> Opens at `http://localhost:5174`.

### 3. Typecheck & Production Builds
```bash
npm run typecheck       # Type-check the main app
npm run build           # Build main app -> dist/
npm run landing:build   # Build landing page -> landing/dist/
```

### 4. Deploy to Firebase Hosting
```bash
npm run app:deploy      # Build & deploy main app to fiscora-students
npm run landing:deploy  # Build & deploy landing page to fiscora-landing
```

### 5. Build for Android (Capacitor)
See [ANDROID_SETUP.md](ANDROID_SETUP.md) for the full walkthrough, or run:
```bash
npm run cap:sync
npm run cap:open:android
```

---

<div align="center">
  Built for students who'd rather spend time living campus life than wrestling with spreadsheets.
</div>
