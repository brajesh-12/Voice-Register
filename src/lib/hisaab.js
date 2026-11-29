// All money math lives here, in plain code. The voice layer never calculates.

export function rupees(n) {
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

export function dayStatus(project, date, workerId) {
  return project.attendance[date]?.[workerId] || null;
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
  return { present, half, absent, total: project.workers.length, advances };
}

export function hisaabRows(project, { from, to, workerId }) {
  const inRange = (d) => d >= from && d <= to;
  const workers = workerId
    ? project.workers.filter((w) => w.id === workerId)
    : project.workers;

  return workers.map((w) => {
    let present = 0, half = 0;
    for (const [date, day] of Object.entries(project.attendance)) {
      if (!inRange(date)) continue;
      if (day[w.id] === 'present') present++;
      if (day[w.id] === 'half') half++;
    }
    const days = present + half * 0.5;
    const earned = days * w.wage;
    const advance = sumFor(project.advances, w.id, inRange);
    const paid = sumFor(project.payments, w.id, inRange);
    return { worker: w, present, half, days, earned, advance, paid, due: earned - advance - paid };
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
      `${r.worker.name}: ${r.days} din × ${rupees(r.worker.wage)} = ${rupees(r.earned)}` +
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
