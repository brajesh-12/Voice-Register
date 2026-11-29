// Small date helpers. All dates are stored as local "YYYY-MM-DD" strings.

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
  return { from: '0000-01-01', to: today };
}

export const PERIOD_LABEL = { week: 'Is hafte', month: 'Is mahine', all: 'Shuru se' };

export function prettyDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
