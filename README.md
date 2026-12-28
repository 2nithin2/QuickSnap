# QuickSnap — Life OS

A personal everyday idea turned into a working app — built with **React + Vite** to make smarter purchase and life-balance decisions. QuickSnap combines a psychological principle (**Delayed Gratification**) with a classic DSA algorithm (**0/1 Knapsack Dynamic Programming**) to reduce impulse buying and balance daily recovery.

## Core Idea

- **Delayed Gratification (Psychology):** Instead of buying impulsively, snap a wish first and log recurring urges with emotion tags (`Impulsive`, `Rational`, `Urgent`, `Calm`) and notes. Wishes earn higher priority the more often and longer you genuinely want them:
  ```
  Score = (Reps × A + Days Held × B) × (1 + (100 - Category Battery) / 100)
  ```
- **Dual 0/1 Knapsack (DSA / Dynamic Programming):** Implemented in [`src/utils/optimizer.js`](src/utils/optimizer.js):
  - **Purchase Optimizer (`knapsack01`):** Picks the combination of wishes that maximizes total priority score within your budget (₹). Scales large budgets to keep the DP table capped at 5,000 states.
  - **Recovery Optimizer (`knapsackActivities`):** Picks unique recovery activities that maximize battery-deficit recovery within your available time (minutes).

## Features

- **Home:** 8 life-wheel batteries (*Mind, Health, Relationships, Career, Finance, Growth, Spirituality, Recreation*) with `-8%/day` decay, habit streak, daily checklist, and low-battery tips.
- **QuickSnap (Wishlist):** Log wishes, add repeat reminders, view an expandable emotion timeline, and mark items as purchased.
- **Balance:** Track recovery activities or log quickly using presets.
- **Insights:** Life balance radar chart, weekly star ratings, wish score rankings, and emotion frequency breakdown.
- **Generate:** Run the dual 0/1 Knapsack optimizer with adjustable budget, recovery time, and weights (`A`, `B`).
- **Archive:** History of purchased wishes and logged recovery activities.
- **Simulation Sandbox:** Toggle between **Real Time** and simulated days (1–30) with walkthrough snapshots.
- **Optional Cloud Sync:** Saves locally via `localStorage` with optional Google Sheets sync via an Apps Script Web App URL (configurable in **Settings** or `VITE_SHEET_URL`).

## Tech Stack

- **React 19** + **Vite 5**
- **Web Audio API** for synthesized UI feedback sounds ([`src/utils/sounds.js`](src/utils/sounds.js))
- **Oxlint** for linting
- **LocalStorage** (+ optional Google Apps Script sync)

## Getting Started

```bash
npm install
npm run dev
```

Build and lint:

```bash
npm run build
npm run lint
```

## Project Structure

```
src/
├── App.jsx              # Main UI, tabs, simulation sandbox & state
├── utils/
│   ├── optimizer.js     # Priority scoring & dual 0/1 Knapsack DP
│   └── sounds.js        # Web Audio API UI sound effects
└── assets/              # Logo and static assets
```
