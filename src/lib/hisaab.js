import { hours, t } from './i18n.js';
import { todayKey } from './dates.js';
// All money math lives here, in plain code. The voice layer never calculates.

// Daily wage on a given day. worker.wage is the starting wage; worker.rateChanges
// holds later changes [{ from: 'YYYY-MM-DD', wage }], so old days keep their old rate.
export function wageOn(worker, date = todayKey()) {
  let wage = worker.wage;
  for (const c of worker.rateChanges || []) if (c.from <= date) wage = c.wage;
  return wage;
}
// The next change that hasn't started yet ("₹750 from 1 Dec"), if any.
export function upcomingRate(worker, today = todayKey()) {
  return (worker.rateChanges || []).find((c) => c.from > today) || null;
}

export function rupees(n) {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function dayStatus(project, date, workerId) {
  return project.attendance[date]?.[workerId] || null;
}

// Overtime: hours per worker per day (only on full days).
// Rate per hour: the worker's own rate → the site's rate → auto (daily wage ÷ 8-hour day).
export const HOURS_PER_DAY = 8;
export function autoOtRate(worker, date = todayKey()) {
  return Math.round(wageOn(worker, date) / HOURS_PER_DAY);
}
export function otRate(worker, project, date = todayKey()) {
  return worker.otRate || project?.otRate || autoOtRate(worker, date);
}
export function otRateSource(worker, project) {
  return worker.otRate ? 'worker' : project?.otRate ? 'site' : 'auto';
}
export function overtimeHours(project, date, workerId) {
  return project.overtime?.[date]?.[workerId] || 0;
}

export function summaryForDay(project, date) {
  const day = project.attendance[date] || {};
  let present = 0, half = 0, absent = 0;
  for (const w of project.workers) {
    const s = day[w.id];
    if (s === 'present') present++;
    else if (s === 'half') half++;
    else if (s === 'absent') absent++;
  }
  const advances = project.advances
    .filter((a) => a.date === date)
    .reduce((sum, a) => sum + a.amount, 0);
  const overtime = Object.values(project.overtime?.[date] || {}).filter((h) => h > 0).length;
  return { present, half, absent, total: project.workers.length, advances, overtime };
}

export function hisaabRows(project, { from, to, workerId }) {
  const inRange = (d) => d >= from && d <= to;
  const workers = workerId
    ? project.workers.filter((w) => w.id === workerId)
    : project.workers;

  return workers.map((w) => {
    let present = 0, half = 0, absent = 0;
    // days worked at each daily rate: { 700: 12, 750: 8 } — each day is paid at its own rate
    const byRate = new Map();
    for (const [date, day] of Object.entries(project.attendance)) {
      if (!inRange(date)) continue;
      const s = day[w.id];
      if (s === 'present') present++;
      if (s === 'half') half++;
      if (s === 'absent') absent++;
      if (s === 'present' || s === 'half') {
        const wage = wageOn(w, date);
        byRate.set(wage, (byRate.get(wage) || 0) + (s === 'half' ? 0.5 : 1));
      }
    }
    let otHours = 0, otPay = 0;
    for (const [date, day] of Object.entries(project.overtime || {})) {
      if (!inRange(date) || !day[w.id]) continue;
      otHours += day[w.id];
      otPay += day[w.id] * otRate(w, project, date);
    }
    const days = present + half * 0.5;
    const rates = [...byRate].map(([wage, d]) => ({ wage, days: d })).sort((a, b) => a.wage - b.wage);
    const earned = rates.reduce((x, r) => x + r.days * r.wage, 0) + otPay;
    const advance = sumFor(project.advances, w.id, inRange);
    const paid = sumFor(project.payments, w.id, inRange);
    return { worker: w, present, half, absent, days, rates, otHours, otPay, earned, advance, paid, due: earned - advance - paid };
  });
}

function sumFor(list, workerId, inRange) {
  return list
    .filter((x) => x.workerId === workerId && inRange(x.date))
    .reduce((s, x) => s + x.amount, 0);
}

export function totals(rows) {
  return rows.reduce(
    (t, r) => ({
      days: t.days + r.days,
      earned: t.earned + r.earned,
      advance: t.advance + r.advance,
      paid: t.paid + r.paid,
      due: t.due + r.due,
    }),
    { days: 0, earned: 0, advance: 0, paid: 0, due: 0 }
  );
}

export function shareText(project, rows, periodLabel) {
  const lines = [t('wa_title', { site: project.name, period: periodLabel }), ''];
  for (const r of rows) {
    lines.push(
      `${r.worker.name}: ${rateText(r)}` +
        (r.otHours ? t('wa_ot', { h: hours(r.otHours) }) : '') +
        ` = ${rupees(r.earned)}` +
        (r.advance ? t('wa_adv', { amt: rupees(r.advance) }) : '') +
        (r.paid ? t('wa_paid', { amt: rupees(r.paid) }) : '') +
        t('wa_due', { amt: rupees(r.due) })
    );
  }
  if (rows.length > 1) {
    lines.push('', t('wa_total', { amt: rupees(totals(rows).due) }));
  }
  return lines.join('\n');
}

export function whatsappLink(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

// "21 din × ₹700" — or, when the rate changed in the period, "12 din × ₹700 + 8 din × ₹750"
export function rateText(row) {
  if (!row.rates.length) return t('days_x', { days: 0, wage: rupees(wageOn(row.worker)) });
  return row.rates.map((r) => t('days_x', { days: r.days, wage: rupees(r.wage) })).join(' + ');
}
