// All money math lives here, in plain code. The voice layer never calculates.

export function rupees(n) {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function dayStatus(project, date, workerId) {
  return project.attendance[date]?.[workerId] || null;
}

// Overtime: hours per worker per day. Paid per hour = daily wage ÷ 8 (an 8-hour day),
// unless a worker has their own otRate.
export const HOURS_PER_DAY = 8;
export function otRate(worker) {
  return worker.otRate || Math.round(worker.wage / HOURS_PER_DAY);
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
    for (const [date, day] of Object.entries(project.attendance)) {
      if (!inRange(date)) continue;
      if (day[w.id] === 'present') present++;
      if (day[w.id] === 'half') half++;
      if (day[w.id] === 'absent') absent++;
    }
    let otHours = 0;
    for (const [date, day] of Object.entries(project.overtime || {})) {
      if (inRange(date)) otHours += day[w.id] || 0;
    }
    const days = present + half * 0.5;
    const otPay = otHours * otRate(w);
    const earned = days * w.wage + otPay;
    const advance = sumFor(project.advances, w.id, inRange);
    const paid = sumFor(project.payments, w.id, inRange);
    return { worker: w, present, half, absent, days, otHours, otPay, earned, advance, paid, due: earned - advance - paid };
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
  const lines = [`*${project.name}* — hisaab (${periodLabel})`, ''];
  for (const r of rows) {
    lines.push(
      `${r.worker.name}: ${r.days} din × ${rupees(r.worker.wage)}` +
        (r.otHours ? ` + ${r.otHours} ghante OT` : '') +
        ` = ${rupees(r.earned)}` +
        (r.advance ? `, advance ${rupees(r.advance)}` : '') +
        (r.paid ? `, diye ${rupees(r.paid)}` : '') +
        ` → *baaki ${rupees(r.due)}*`
    );
  }
  if (rows.length > 1) {
    lines.push('', `Kul baaki: *${rupees(totals(rows).due)}*`);
  }
  return lines.join('\n');
}

export function whatsappLink(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}
