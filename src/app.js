/* ============================================================
   MOMENTUM — app.js
   Pure vanilla JS, no dependencies.
   Data persisted to localStorage.
   Week starts on Monday (ISO standard — see ANSWERS.md).
   ============================================================ */

'use strict';

// ── Constants ────────────────────────────────────────────────
const STORAGE_HABITS   = 'momentum_habits';
const STORAGE_CHECKS   = 'momentum_checks';

const DAY_NAMES_SHORT  = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_NAMES_FULL   = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTH_NAMES      = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ── State ────────────────────────────────────────────────────
let habits       = [];   // [{ id, name, createdAt }]
let checks       = {};   // { "YYYY-MM-DD:habitId": boolean }
let weekOffset   = 0;    // 0 = current week, -1 = last week, etc.
let editingId    = null; // habit id currently open in modal

// ── Persistence ──────────────────────────────────────────────
function loadState() {
  try {
    const h = localStorage.getItem(STORAGE_HABITS);
    const c = localStorage.getItem(STORAGE_CHECKS);
    habits = h ? JSON.parse(h) : [];
    checks = c ? JSON.parse(c) : {};
  } catch {
    habits = [];
    checks = {};
  }
}

function saveHabits() {
  localStorage.setItem(STORAGE_HABITS, JSON.stringify(habits));
}

function saveChecks() {
  localStorage.setItem(STORAGE_CHECKS, JSON.stringify(checks));
}

// ── Date utilities ────────────────────────────────────────────
/** Return YYYY-MM-DD for a Date object */
function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Today's Date, time-zeroed */
function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Return the Monday of the ISO week containing `date`.
 * getDay() → 0=Sun … 6=Sat; ISO: 1=Mon … 7=Sun
 */
function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay(); // 0=Sun
  const diff = dow === 0 ? -6 : 1 - dow; // days to subtract to reach Monday
  d.setDate(d.getDate() + diff);
  return d;
}

/**
 * Return array of 7 Date objects for the week (Mon–Sun)
 * at `weekOffset` relative to today's ISO week.
 */
function weekDates(offset) {
  const mon = mondayOf(today());
  mon.setDate(mon.getDate() + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(d.getDate() + i);
    return d;
  });
}

function checkKey(dateStr, habitId) {
  return `${dateStr}:${habitId}`;
}

function isChecked(dateStr, habitId) {
  return !!checks[checkKey(dateStr, habitId)];
}

function toggleCheck(dateStr, habitId) {
  const key = checkKey(dateStr, habitId);
  checks[key] = !checks[key];
  if (!checks[key]) delete checks[key]; // keep storage clean
  saveChecks();
}

// ── Streak calculation ────────────────────────────────────────
/**
 * Streak: consecutive days checked up to (but not including) tomorrow.
 * If today is checked, we count from today backwards.
 * If today is NOT checked, we count from yesterday backwards.
 * This way the streak survives the start of a new day.
 */
function computeStreak(habitId) {
  const t = today();
  const todayStr = dateKey(t);
  let streak = 0;

  // Start from today; if today is unchecked, start from yesterday
  const startDate = new Date(t);
  if (!isChecked(todayStr, habitId)) {
    startDate.setDate(startDate.getDate() - 1);
  }

  // Walk backwards from startDate
  const cursor = new Date(startDate);
  while (true) {
    const key = dateKey(cursor);
    if (!isChecked(key, habitId)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
    // Safety: stop at habit creation date
    const habit = habits.find(h => h.id === habitId);
    if (habit && dateKey(cursor) < dateKey(new Date(habit.createdAt))) break;
    if (streak > 3650) break; // hard cap
  }
  return streak;
}

// ── Rendering ─────────────────────────────────────────────────
function renderWeekLabel(dates) {
  const first = dates[0];
  const last  = dates[6];
  const fStr = `${MONTH_NAMES[first.getMonth()]} ${first.getDate()}`;
  const lStr = first.getMonth() === last.getMonth()
    ? `${last.getDate()}`
    : `${MONTH_NAMES[last.getMonth()]} ${last.getDate()}`;
  document.getElementById('week-label').textContent = `${fStr} – ${lStr}`;

  const todayBtn = document.getElementById('today-btn');
  if (weekOffset !== 0) {
    todayBtn.classList.add('visible');
  } else {
    todayBtn.classList.remove('visible');
  }
}

function renderDayHeaders(dates) {
  const container = document.getElementById('day-headers');
  const todayStr = dateKey(today());
  container.innerHTML = '';

  // Habit label spacer
  const spacer = document.createElement('div');
  spacer.className = 'day-header-spacer';
  spacer.setAttribute('role', 'columnheader');
  spacer.setAttribute('aria-label', 'Habit');
  container.appendChild(spacer);

  dates.forEach((d, i) => {
    const dStr = dateKey(d);
    const isToday = dStr === todayStr;
    const col = document.createElement('div');
    col.className = `day-header${isToday ? ' today' : ''}`;
    col.setAttribute('role', 'columnheader');
    col.setAttribute('aria-label', `${DAY_NAMES_FULL[i]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}${isToday ? ', today' : ''}`);
    col.innerHTML = `
      <span class="day-name" aria-hidden="true">${DAY_NAMES_SHORT[i]}</span>
      <span class="day-num" aria-hidden="true">${d.getDate()}</span>
    `;
    container.appendChild(col);
  });

  // Streak header
  const sh = document.createElement('div');
  sh.className = 'day-header-streak';
  sh.setAttribute('role', 'columnheader');
  sh.setAttribute('aria-label', 'Current streak');
  sh.innerHTML = `<span class="streak-header-label">Streak</span>`;
  container.appendChild(sh);
}

function renderHabits(dates) {
  const container = document.getElementById('habits-list');
  const emptyState = document.getElementById('empty-state');
  const todayStr = dateKey(today());

  container.innerHTML = '';

  if (habits.length === 0) {
    emptyState.classList.add('visible');
    return;
  }
  emptyState.classList.remove('visible');

  habits.forEach(habit => {
    const row = document.createElement('div');
    row.className = 'habit-row';
    row.setAttribute('role', 'row');
    row.dataset.habitId = habit.id;

    // Label cell
    const labelCell = document.createElement('div');
    labelCell.className = 'habit-label-cell';
    labelCell.setAttribute('role', 'rowheader');
    labelCell.setAttribute('tabindex', '0');
    labelCell.setAttribute('aria-label', `${habit.name}, click to edit`);
    labelCell.innerHTML = `
      <span class="habit-name">${escapeHtml(habit.name)}</span>
      <span class="edit-icon" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
          <path d="M9.5 1.5L11.5 3.5L4.5 10.5H2.5V8.5L9.5 1.5Z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
    `;
    labelCell.addEventListener('click', () => openModal(habit.id));
    labelCell.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(habit.id); }
    });

    row.appendChild(labelCell);

    // Check cells — one per day
    dates.forEach((d, i) => {
      const dStr = dateKey(d);
      const isFuture = dStr > todayStr;
      const isToday  = dStr === todayStr;
      const checked  = isChecked(dStr, habit.id);

      const cell = document.createElement('div');
      cell.className = `check-cell${isToday ? ' today-col' : ''}${isFuture ? ' future-col' : ''}`;
      cell.setAttribute('role', 'cell');

      const btn = document.createElement('button');
      btn.className = `check-btn${checked ? ' checked' : ''}`;
      btn.dataset.date = dStr;
      btn.dataset.habitId = habit.id;
      btn.setAttribute('aria-label',
        `${DAY_NAMES_FULL[i]}: ${checked ? 'Completed — click to unmark' : 'Not completed — click to mark'}`);
      btn.setAttribute('aria-pressed', String(checked));
      btn.innerHTML = `
        <svg class="check-icon" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M2 6L5 9L10 3" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;

      if (!isFuture) {
        btn.addEventListener('click', () => handleCheck(btn, dStr, habit.id));
      } else {
        btn.setAttribute('disabled', '');
        btn.setAttribute('aria-disabled', 'true');
      }

      cell.appendChild(btn);
      row.appendChild(cell);
    });

    // Streak cell
    const streak = computeStreak(habit.id);
    const streakCell = document.createElement('div');
    streakCell.className = 'streak-cell';
    streakCell.setAttribute('role', 'cell');
    streakCell.setAttribute('aria-label', `${streak} day streak`);

    let badgeClass = 'zero';
    let flame = '';
    if (streak >= 14) { badgeClass = 'high'; flame = '🔥'; }
    else if (streak >= 5) { badgeClass = 'mid'; flame = '✦'; }
    else if (streak >= 1) { badgeClass = 'low'; }

    streakCell.innerHTML = `
      <span class="streak-badge ${badgeClass}" aria-hidden="true">
        ${flame ? `<span class="streak-flame">${flame}</span>` : ''}
        ${streak > 0 ? streak : '—'}
      </span>
    `;
    row.appendChild(streakCell);

    container.appendChild(row);
  });
}

function render() {
  const dates = weekDates(weekOffset);
  renderWeekLabel(dates);
  renderDayHeaders(dates);
  renderHabits(dates);
}

// ── Interaction handlers ──────────────────────────────────────
function handleCheck(btn, dateStr, habitId) {
  toggleCheck(dateStr, habitId);
  const checked = isChecked(dateStr, habitId);
  btn.classList.toggle('checked', checked);
  btn.setAttribute('aria-pressed', String(checked));

  if (checked) {
    btn.classList.add('just-checked');
    btn.addEventListener('animationend', () => btn.classList.remove('just-checked'), { once: true });
  }

  // Update the streak cell only (cheaper than full re-render)
  const row = btn.closest('.habit-row');
  const streakCell = row.querySelector('.streak-cell');
  const streak = computeStreak(habitId);
  let badgeClass = 'zero';
  let flame = '';
  if (streak >= 14) { badgeClass = 'high'; flame = '🔥'; }
  else if (streak >= 5) { badgeClass = 'mid'; flame = '✦'; }
  else if (streak >= 1) { badgeClass = 'low'; }
  streakCell.setAttribute('aria-label', `${streak} day streak`);
  streakCell.innerHTML = `
    <span class="streak-badge ${badgeClass}" aria-hidden="true">
      ${flame ? `<span class="streak-flame">${flame}</span>` : ''}
      ${streak > 0 ? streak : '—'}
    </span>
  `;
}

function addHabit(name) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const habit = {
    id: crypto.randomUUID ? crypto.randomUUID() : `h_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    name: trimmed,
    createdAt: Date.now(),
  };
  habits.push(habit);
  saveHabits();
  render();
  // Animate the new row in
  const row = document.querySelector(`[data-habit-id="${habit.id}"]`);
  if (row) row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── Modal ─────────────────────────────────────────────────────
function openModal(habitId) {
  editingId = habitId;
  const habit = habits.find(h => h.id === habitId);
  if (!habit) return;

  const overlay = document.getElementById('modal-overlay');
  const input = document.getElementById('edit-input');
  input.value = habit.name;

  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');

  requestAnimationFrame(() => {
    input.focus();
    input.select();
  });
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  editingId = null;
}

function saveEdit() {
  if (!editingId) return;
  const input = document.getElementById('edit-input');
  const name = input.value.trim();
  if (!name) return;
  const habit = habits.find(h => h.id === editingId);
  if (habit) { habit.name = name; saveHabits(); }
  closeModal();
  render();
}

function deleteHabit() {
  if (!editingId) return;
  if (!confirm('Delete this habit and all its history?')) return;
  habits = habits.filter(h => h.id !== editingId);
  // Optionally clean up checks — keeps storage lean
  Object.keys(checks).forEach(k => {
    if (k.endsWith(`:${editingId}`)) delete checks[k];
  });
  saveHabits();
  saveChecks();
  closeModal();
  render();
}

// ── Event wiring ──────────────────────────────────────────────
function initEvents() {
  // Add habit
  const addBtn   = document.getElementById('add-btn');
  const addInput = document.getElementById('habit-input');

  addBtn.addEventListener('click', () => {
    addHabit(addInput.value);
    addInput.value = '';
    addInput.focus();
  });

  addInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      addHabit(addInput.value);
      addInput.value = '';
    }
  });

  // Week navigation
  document.getElementById('prev-week').addEventListener('click', () => {
    weekOffset--;
    render();
  });

  document.getElementById('next-week').addEventListener('click', () => {
    weekOffset++;
    render();
  });

  document.getElementById('today-btn').addEventListener('click', () => {
    weekOffset = 0;
    render();
  });

  // Modal
  document.getElementById('save-btn').addEventListener('click', saveEdit);
  document.getElementById('cancel-btn').addEventListener('click', closeModal);
  document.getElementById('delete-btn').addEventListener('click', deleteHabit);

  document.getElementById('edit-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') closeModal();
  });

  // Close modal on overlay click
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    // Arrow key week navigation (when not in an input)
    if (document.activeElement.tagName !== 'INPUT') {
      if (e.key === 'ArrowLeft')  { weekOffset--; render(); }
      if (e.key === 'ArrowRight') { weekOffset++; render(); }
    }
  });
}

// ── Utilities ─────────────────────────────────────────────────
function escapeHtml(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(str));
  return d.innerHTML;
}

// ── Init ──────────────────────────────────────────────────────
loadState();
initEvents();
render();
