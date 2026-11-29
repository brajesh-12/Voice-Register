// Answers to spoken questions, calculated from the register in plain code.
// Both modes use this: Basic mode (rules.js) and AI mode (server) only decide
// WHAT is being asked; the numbers always come from here.

import { hisaabRows, otRate, rupees, summaryForDay, totals } from './hisaab.js';
import { periodRange, PERIOD_LABEL, prettyDate, shortDate, todayKey, addDays } from './dates.js';

const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const dayLabel = (date) => (date === todayKey() ? 'Aaj' : date === addDays(todayKey(), -1) ? 'Kal' : prettyDate(date));
const fmtDays = (d) => (Number.isInteger(d) ? String(d) : d.toFixed(1));
const hrs = (h) => `${h} ${h === 1 ? 'ghanta' : 'ghante'}`;
const NONE = {
  absent: 'sab aaye, koi chhutti pe nahi tha',
  half: 'koi aadha din nahi aaya',
  present: 'koi nahi aaya',
  overtime: 'kisi ka overtime nahi hai',
  advance: 'kisi ne advance nahi liya',
  due: 'kisi ka kuch baaki nahi hai',
};

// Returns { text, items?, worker?, share? }. `text` is also spoken aloud.
export function answer(q, project) {
  const worker = q.workerId ? project.workers.find((w) => w.id === q.workerId) : null;
  const range = q.period ? periodRange(q.period) : null;
  const periodText = q.period ? lower(PERIOD_LABEL[q.period]) : '';
  const needsWorker = ['due', 'advance', 'days', 'overtime', 'wage', 'when_advance', 'when_paid', 'last_seen', 'dates_status'];
  if (needsWorker.includes(q.type) && !worker) return { text: 'Kiska? Naam ke saath poochiye.' };
  const row = worker && range ? hisaabRows(project, { ...range, workerId: worker.id })[0] : null;

  switch (q.type) {
    case 'due':
      return {
        text: `${worker.name}: ${fmtDays(row.days)} din × ${rupees(worker.wage)}` +
          (row.otHours ? ` + ${row.otHours} ghante OT` : '') +
          ` = ${rupees(row.earned)}` +
          (row.advance ? `, advance ${rupees(row.advance)}` : '') +
          (row.paid ? `, diye ${rupees(row.paid)}` : '') +
          `. Baaki ${rupees(row.due)}.`,
        share: true,
      };

    case 'advance':
      return { text: `${worker.name} ka ${periodText} advance ${rupees(row.advance)} hai.`, share: true };

    case 'hisaab': {
      if (worker) return { ...answer({ ...q, type: 'due' }, project), share: true };
      const t = totals(hisaabRows(project, range));
      return { text: `Sabka hisaab (${periodText}): kamaya ${rupees(t.earned)}, diya ${rupees(t.advance + t.paid)}, baaki ${rupees(t.due)}.`, share: true };
    }

    case 'days': {
      const parts = [`${row.present} poore din`];
      if (row.half) parts.push(`${row.half} aadha din`);
      if (row.absent) parts.push(`${row.absent} din nahi aaya`);
      return { text: `${worker.name} ${periodText} ${fmtDays(row.days)} din aaya (${parts.join(', ')}).`, share: true };
    }

    case 'overtime':
      return row.otHours
        ? { text: `${worker.name} ne ${periodText} ${hrs(row.otHours)} overtime kiya: ${rupees(row.otPay)} (${rupees(otRate(worker))}/ghanta).`, share: true }
        : { text: `${worker.name} ka ${periodText} koi overtime nahi hai.` };

    case 'wage':
      return { text: `${worker.name} ki dihadi ${rupees(worker.wage)} hai. Overtime ${rupees(otRate(worker))} per ghanta.` };

    case 'count': {
      const s = summaryForDay(project, q.date);
      if (!s.present && !s.half && !s.absent) return { text: `${dayLabel(q.date)} ki haazri abhi nahi lagi.` };
      return { text: `${dayLabel(q.date)}: ${s.present} poore din, ${s.half} aadha din, ${s.absent} nahi aaye.` };
    }

    case 'team_size':
      return { text: `${project.name} pe ${plural(project.workers.length, 'labour hai', 'labour hain')}.` };

    case 'total_due': {
      const t = totals(hisaabRows(project, range));
      return { text: `${PERIOD_LABEL[q.period]} kul ${rupees(t.due)} dena baaki hai (kamaya ${rupees(t.earned)}, diya ${rupees(t.advance + t.paid)}).`, share: true };
    }

    case 'when_advance':
    case 'when_paid': {
      const list = (q.type === 'when_advance' ? project.advances : project.payments)
        .filter((x) => x.workerId === worker.id)
        .sort((a, b) => b.date.localeCompare(a.date));
      const what = q.type === 'when_advance' ? 'advance' : 'paise';
      const given = q.type === 'when_advance' ? 'diya tha' : 'diye the';
      if (!list.length) return { text: `${worker.name} ko abhi tak ${what} nahi ${q.type === 'when_advance' ? 'diya' : 'diye'}.` };
      return {
        text: `${worker.name} ko aakhri ${what} ${shortDate(list[0].date)} ko ${rupees(list[0].amount)} ${given}.`,
        items: list.length > 1 ? list.slice(0, 8).map((x) => `${shortDate(x.date)}: ${rupees(x.amount)}`) : undefined,
      };
    }

    case 'last_seen': {
      const dates = Object.keys(project.attendance).sort().reverse();
      const last = dates.find((d) => ['present', 'half'].includes(project.attendance[d][worker.id]));
      return last
        ? { text: `${worker.name} aakhri baar ${dayLabel(last) === 'Aaj' ? 'aaj' : dayLabel(last) === 'Kal' ? 'kal' : `${shortDate(last)} ko`} aaya tha.` }
        : { text: `${worker.name} ki koi haazri nahi lagi hai.` };
    }

    case 'dates_status': {
      const label = { absent: 'nahi aaya', half: 'aadha din aaya', overtime: 'overtime kiya' }[q.status];
      const dates = datesFor(project, worker.id, q.status, range);
      const none = { absent: 'ek bhi din chhutti nahi li', half: 'kabhi aadha din nahi aaya', overtime: 'koi overtime nahi kiya' }[q.status];
      if (!dates.length) return { text: `${worker.name} ne ${periodText} ${none}.` };
      return {
        text: `${worker.name} ${periodText} ${plural(dates.length, 'din', 'din')} ${label}.`,
        items: dates.slice(0, 12).map((d) => q.status === 'overtime' ? `${shortDate(d)}: ${hrs(project.overtime[d][worker.id])}` : shortDate(d)),
      };
    }

    case 'who':
      return whoAnswer(q, project);

    case 'top':
      return topAnswer(q, project);

    default:
      return { text: 'Samajh nahi aaya.' };
  }
}

function datesFor(project, workerId, status, range) {
  const inRange = (d) => d >= range.from && d <= range.to;
  if (status === 'overtime') {
    return Object.keys(project.overtime || {}).filter((d) => inRange(d) && project.overtime[d][workerId] > 0).sort().reverse();
  }
  return Object.keys(project.attendance).filter((d) => inRange(d) && project.attendance[d][workerId] === status).sort().reverse();
}

// "Kaun kaun nahi aaya", "Kiska kiska overtime hai" — on one day, or over a week/month.
function whoAnswer(q, project) {
  const name = (id) => project.workers.find((w) => w.id === id)?.name;
  const label = { absent: 'nahi aaye', half: 'aadha din aaye', present: 'aaye', overtime: 'overtime', advance: 'advance liya', due: 'baaki' }[q.status];

  if (q.date) {
    const d = q.date;
    let items = [];
    if (q.status === 'overtime') {
      items = Object.entries(project.overtime?.[d] || {}).filter(([, h]) => h > 0).map(([id, h]) => `${name(id)}: ${hrs(h)}`);
    } else if (q.status === 'advance') {
      items = project.advances.filter((a) => a.date === d).map((a) => `${name(a.workerId)}: ${rupees(a.amount)}`);
    } else if (q.status === 'due') {
      return whoAnswer({ ...q, date: undefined, period: 'week' }, project);
    } else {
      items = project.workers.filter((w) => project.attendance[d]?.[w.id] === q.status).map((w) => w.name);
    }
    const when = dayLabel(d);
    const marked = Object.keys(project.attendance[d] || {}).length > 0;
    if (!items.length) {
      if (!marked && ['absent', 'half', 'present'].includes(q.status)) return { text: `${when} ki haazri abhi nahi lagi.` };
      return { text: `${when} ${NONE[q.status]}.` };
    }
    return { text: `${when} ${label}: ${items.length} log.`, items };
  }

  const range = periodRange(q.period);
  const rows = hisaabRows(project, range);
  const period = PERIOD_LABEL[q.period];
  const pick = {
    overtime: (r) => r.otHours && `${r.worker.name}: ${hrs(r.otHours)} (${rupees(r.otPay)})`,
    absent: (r) => r.absent && `${r.worker.name}: ${plural(r.absent, 'din', 'din')}`,
    half: (r) => r.half && `${r.worker.name}: ${plural(r.half, 'din', 'din')}`,
    present: (r) => r.days && `${r.worker.name}: ${fmtDays(r.days)} din`,
    advance: (r) => r.advance && `${r.worker.name}: ${rupees(r.advance)}`,
    due: (r) => r.due > 0 && `${r.worker.name}: ${rupees(r.due)}`,
  }[q.status];
  const items = rows.map(pick).filter(Boolean);
  if (!items.length) return { text: `${period} ${NONE[q.status]}.` };
  return { text: `${period} ${label}: ${items.length} log.`, items };
}

// "Sabse zyada chhutti kisne li" etc. — top 3 by a measure.
function topAnswer(q, project) {
  const rows = hisaabRows(project, periodRange(q.period));
  const by = {
    absent: [(r) => r.absent, (r) => plural(r.absent, 'chhutti', 'chhutti'), 'chhutti'],
    overtime: [(r) => r.otHours, (r) => `${hrs(r.otHours)} OT`, 'overtime'],
    advance: [(r) => r.advance, (r) => `${rupees(r.advance)} advance`, 'advance'],
    due: [(r) => r.due, (r) => `${rupees(r.due)} baaki`, 'baaki'],
    days: [(r) => r.days, (r) => `${fmtDays(r.days)} din`, 'din kaam'],
  }[q.metric];
  const [value, fmt, word] = by;
  const ranked = rows.filter((r) => value(r) > 0).sort((a, b) => value(b) - value(a));
  const period = PERIOD_LABEL[q.period];
  if (!ranked.length) return { text: `${period} kisi ka ${word === 'din kaam' ? 'kaam' : word} nahi hai.` };
  return {
    text: `${period} sabse zyada ${word}: ${ranked[0].worker.name} (${fmt(ranked[0])}).`,
    items: ranked.slice(0, 3).map((r, i) => `${i + 1}. ${r.worker.name}: ${fmt(r)}`),
  };
}
