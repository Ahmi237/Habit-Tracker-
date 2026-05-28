# Momentum — Habit Tracker

A single-page daily habit tracker with weekly grids, streaks, and full week navigation. No build step required.

---

## How to run

**Option 1 — just open the file**

```bash
open index.html
```

> Works in any modern browser (Chrome, Firefox, Safari, Edge). No server needed.

**Option 2 — local dev server (recommended, avoids any CORS edge cases)**

```bash
npx serve .
# or
python3 -m http.server 8080
# then open http://localhost:8080
```

No packages to install. Zero dependencies. Pure HTML, CSS, and JavaScript.

---

## What it does

- Add, rename, and delete habits
- Weekly grid: habits on the left, days across the top
- Today's column is highlighted at a glance
- Navigate to previous or future weeks; history persists
- Streak counter per habit (consecutive days)
- Persists everything across page reloads via `localStorage`
- Responsive from 360 px mobile to 1440 px desktop
- Keyboard navigable; screen reader labelled

---

## File structure

```
habit-tracker/
├── index.html
├── README.md
├── ANSWERS.md
└── src/
    ├── style.css
    └── app.js
```
