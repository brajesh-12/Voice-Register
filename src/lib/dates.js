// Small date helpers. All dates are stored as local "YYYY-MM-DD" strings.
import { locale, t } from './i18n.js';

export function toKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayKey() {
  return toKey(new Date());
}

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + n);
  return toKey(date);
}

// Monday-based week start
export function weekStart(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const dow = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - dow);
  return toKey(date);
}

export function monthStart(key) {
  return key.slice(0, 8) + '01';
}

export function periodRange(period, today = todayKey()) {
  if (period === 'week') return { from: weekStart(today), to: today };
  if (period === 'month') return { from: monthStart(today), to: today };
  if (period === 'last_week') {
    const start = addDays(weekStart(today), -7);
    return { from: start, to: addDays(start, 6) };
  }
  if (period === 'last_month') {
    const end = addDays(monthStart(today), -1);
    return { from: monthStart(end), to: end };
  }
  return { from: '0000-01-01', to: today };
}

// PERIOD_LABEL.week → "This week" / "Is hafte" / "इस हफ़्ते" in the current language
export const PERIOD_LABEL = new Proxy({}, { get: (_, p) => t('per_' + String(p)) });

// "4 Nov"
export function shortDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
}

export function prettyDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

/* ---------- months (for past hisaab) ---------- */
// "2026-11" style keys
export function monthKey(dateKey = todayKey()) {
  return dateKey.slice(0, 7);
}

export function addMonths(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Whole month, but never past today
export function monthRange(mk, today = todayKey()) {
  const [y, m] = mk.split('-').map(Number);
  const last = toKey(new Date(y, m, 0));
  return { from: `${mk}-01`, to: last < today ? last : today };
}

export function monthLabel(mk) {
  const [y, m] = mk.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
}
