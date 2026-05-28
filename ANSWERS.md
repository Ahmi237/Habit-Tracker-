# ANSWERS.md

---

## 1. How to run

Open `index.html` directly in any modern browser — no build step, no install.

For a local server (recommended):

```bash
npx serve .
# or
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

No deployed URL included (this is a local-only submission per the guidelines).

---

## 2. Stack & design choices

**Stack:** Vanilla HTML, CSS, and JavaScript — no framework, no bundler.

The task is a data-display problem with modest interactivity: a grid, a form, a modal. A framework would add complexity without buying anything. Vanilla JS means one command to run, no `node_modules`, no transpilation, and a codebase a reviewer can read straight through. For a production team project I'd reach for React + Zustand; here, the right tool is no tool.

**Visual decision 1 — the streak column is right-anchored outside the grid.**

The streak number is the payoff — the metric the user actually cares about on a glance. Putting it inside the seven-day grid would crowd the cells; putting it to the left of the habit name buries it. Right-anchoring it as its own column gives it visual weight without competing with the checkmarks. The badge changes colour across three tiers (neutral → amber → green), so colour communicates momentum without any extra words. This affects the `.streak-cell` / `.streak-badge` component and the CSS Grid template (`var(--label-w) repeat(7, var(--cell-size)) var(--streak-w)`).

**Visual decision 2 — today's column is subtly tinted amber, not screaming.**

Most trackers either don't highlight today at all, or they plaster it in a solid accent colour that fights the checkmarks. I used a 4 % amber tint (`rgba(217,119,6,0.04)`) on the column background and a 2 px amber underline on the column header. It's enough to answer "where am I right now?" at a glance without making historical data feel dimmed or secondary. This affects `.check-cell.today-col` and `.day-header.today::after`.

**Week starts on Monday.**

ISO 8601 defines Monday as the first day of the week, which matches how most of the world (and most productivity tools outside the US) think about a "work week." A Mon–Sun layout also means the weekend falls together at the right edge of the grid, which visually separates work-day habits from weekend habits at no cost.

---

## 3. Responsive & accessibility

**360 px phone:**

The CSS grid uses CSS custom properties (`--cell-size`, `--label-w`, `--streak-w`) that scale down in three media-query steps (600 px, 420 px). At 360 px the label column shrinks to `clamp(88px, 28vw, 130px)`, cells drop to 34 px, the "Add" button label hides (icon only), and modal buttons stack vertically. The full habit name shows in the label cell with `text-overflow: ellipsis` so nothing overflows. The grid never requires horizontal scrolling on a real 360 px device.

**1440 px laptop:**

The app is capped at 960 px (`max-width` on `#app`) and centred, preventing the grid from becoming unreadably wide. The label column widens to 220 px so habit names don't truncate. Generous padding (32 px sides) and a subtle card shadow (`box-shadow`) make the grid feel grounded rather than floating.

**Accessibility handled:**

- Every interactive element has `aria-label`, `role`, and `aria-pressed` (check buttons toggle `aria-pressed` live without a full re-render).
- Today's day header announces "today" in its `aria-label`.
- Keyboard: `Tab` navigates all controls; `Enter`/`Space` open the edit modal; `Arrow Left` / `Arrow Right` (when not in an input) step through weeks; `Escape` closes the modal.
- `aria-live="polite"` on the week label and empty state announces changes to screen readers.
- `prefers-reduced-motion` collapses all animations to near-instant.

**Accessibility skipped:**

Focus trap inside the modal. A proper modal should trap `Tab` within it so the user can't accidentally tab to background content. I skipped it because implementing a robust trap (including handling `shift+Tab`, dynamically added focusable elements, and restoring focus on close) adds ~40 lines of careful code, and the brief here is "working frontend," not "WCAG 2.1 AA production component." In a real product I'd use a headless library (Radix, Headless UI) or a well-tested focus trap utility.

---

## 4. AI usage

**Where I used AI:**

1. **Initial streak algorithm outline** — I asked Claude to sketch the logic for "streak counts up to today if today is checked, otherwise up to yesterday." It returned a while-loop walking backwards from the start date. I kept the structure but rewrote the termination condition: the original used a hardcoded `maxDays = 365` limit and broke if the date went before the Unix epoch. I replaced that with a per-habit `createdAt` guard (no point walking before the habit existed) plus a 3650-day absolute cap, and added the `habitId`-not-found safety branch.

2. **CSS Grid column template** — I asked for a grid that puts the habit label, seven equal day cells, and a streak column in one `grid-template-columns` declaration. The AI gave me `200px repeat(7, 48px) 80px` with fixed pixel values. I changed all three to CSS custom properties (`var(--label-w) repeat(7, var(--cell-size)) var(--streak-w)`) so that a single media-query block can reflow the entire grid by updating three variables — instead of overriding the column template at every breakpoint.

3. **ARIA attribute list** — I asked which ARIA roles and attributes apply to a grid where rows are habits and columns are days. It suggested `role="grid"`, `role="row"`, `role="columnheader"`, `role="gridcell"`. I downgraded the outer container from `role="grid"` to `role="table"` because the cells are not interactive grid widgets (they contain buttons); ARIA's `grid` pattern implies the cells themselves are navigable, which conflicts with tab-stopping on the individual buttons inside them.

---

## 5. Honest gap

The weakest part is the mobile label overflow. At 360 px, habit names longer than ~18 characters get truncated with an ellipsis — you can't read "Meditate for 20 minutes" in full. The edit affordance (pencil icon) is also hidden on mobile (`display: none`) to save space, so users have to know to tap the label to open the edit modal.

With another day I'd replace the truncated label with a two-tap pattern: first tap on mobile scrolls the label horizontally (CSS `overflow-x: auto; white-space: nowrap` on a wider inner span); second tap (or long-press) opens the modal. I'd also bring back a visible edit icon on mobile, just smaller and always visible rather than hover-reveal — hover states are meaningless on touch devices anyway.
