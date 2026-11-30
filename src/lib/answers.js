// Answers to spoken questions, calculated from the register in plain code.
// Both modes use this: Basic mode (rules.js) and AI mode (server) only decide
// WHAT is being asked; the numbers always come from here.
// Each sentence is written in English, Hinglish and Hindi: L(en, hinglish, hi).

import { hisaabRows, otRate, rateText, rupees, summaryForDay, totals, upcomingRate, wageOn } from './hisaab.js';
import { periodRange, PERIOD_LABEL, prettyDate, shortDate, todayKey, addDays } from './dates.js';
import { getLanguage, hours as hrs } from './i18n.js';

const L = (en, hinglish, hi) => ({ en, hinglish, hi })[getLanguage()] ?? hinglish;
const lower = (s) => (getLanguage() === 'hi' ? s : s.charAt(0).toLowerCase() + s.slice(1));
const dot = () => L('.', '.', '।');
const fmtDays = (d) => (Number.isInteger(d) ? String(d) : d.toFixed(1));
const days = (n) => L(`${fmtDays(n)} ${n === 1 ? 'day' : 'days'}`, `${fmtDays(n)} din`, `${fmtDays(n)} दिन`);
const people = (n) => L(`${n} ${n === 1 ? 'person' : 'people'}`, `${n} log`, `${n} लोग`);
const dayLabel = (date) =>
  date === todayKey() ? L('Today', 'Aaj', 'आज') : date === addDays(todayKey(), -1) ? L('Yesterday', 'Kal', 'कल') : prettyDate(date);

const NONE = {
  absent: () => L('everyone came, nobody was on leave', 'sab aaye, koi chhutti pe nahi tha', 'सब आए, कोई छुट्टी पर नहीं था'),
  half: () => L('nobody did a half day', 'koi aadha din nahi aaya', 'कोई आधा दिन नहीं आया'),
  present: () => L('nobody came', 'koi nahi aaya', 'कोई नहीं आया'),
  overtime: () => L('nobody has overtime', 'kisi ka overtime nahi hai', 'किसी का ओवरटाइम नहीं है'),
  advance: () => L('nobody took an advance', 'kisi ne advance nahi liya', 'किसी ने एडवांस नहीं लिया'),
  due: () => L('nobody is owed anything', 'kisi ka kuch baaki nahi hai', 'किसी का कुछ बाकी नहीं है'),
};

// Returns { text, items?, share? }. `text` is also spoken aloud.
export function answer(q, project) {
  const worker = q.workerId ? project.workers.find((w) => w.id === q.workerId) : null;
  const range = q.period ? periodRange(q.period) : null;
  const P = q.period ? PERIOD_LABEL[q.period] : '';
  const p = q.period ? lower(P) : '';
  const needsWorker = ['due', 'advance', 'days', 'overtime', 'wage', 'when_advance', 'when_paid', 'last_seen', 'dates_status'];
  if (needsWorker.includes(q.type) && !worker) return { text: L('Whose? Ask with a name.', 'Kiska? Naam ke saath poochiye.', 'किसका? नाम के साथ पूछिए।') };
  const row = worker && range ? hisaabRows(project, { ...range, workerId: worker.id })[0] : null;
  const n = worker?.name;

  switch (q.type) {
    case 'due':
      return {
        text: `${n}: ${rateText(row)}` +
          (row.otHours ? ` + ${hrs(row.otHours)} OT` : '') +
          ` = ${rupees(row.earned)}` +
          (row.advance ? L(`, advance ${rupees(row.advance)}`, `, advance ${rupees(row.advance)}`, `, एडवांस ${rupees(row.advance)}`) : '') +
          (row.paid ? L(`, paid ${rupees(row.paid)}`, `, diye ${rupees(row.paid)}`, `, दिए ${rupees(row.paid)}`) : '') +
          L(`. Due ${rupees(row.due)}.`, `. Baaki ${rupees(row.due)}.`, `। बाकी ${rupees(row.due)}।`),
        share: true,
      };

    case 'advance':
      return {
        text: L(`${n}'s advance ${p}: ${rupees(row.advance)}.`, `${n} ka ${p} advance ${rupees(row.advance)} hai.`, `${n} का ${p} एडवांस ${rupees(row.advance)} है।`),
        share: true,
      };

    case 'hisaab': {
      if (worker) return { ...answer({ ...q, type: 'due' }, project), share: true };
      const t = totals(hisaabRows(project, range));
      const e = rupees(t.earned), g = rupees(t.advance + t.paid), d = rupees(t.due);
      return {
        text: L(`Everyone (${p}): earned ${e}, paid ${g}, due ${d}.`, `Sabka hisaab (${p}): kamaya ${e}, diya ${g}, baaki ${d}.`, `सबका हिसाब (${p}): कमाया ${e}, दिया ${g}, बाकी ${d}।`),
        share: true,
      };
    }

    case 'days': {
      const parts = [L(`${row.present} full`, `${row.present} poore din`, `${row.present} पूरे दिन`)];
      if (row.half) parts.push(L(`${row.half} half`, `${row.half} aadha din`, `${row.half} आधा दिन`));
      if (row.absent) parts.push(L(`${row.absent} absent`, `${row.absent} din nahi aaya`, `${row.absent} दिन नहीं आया`));
      return {
        text: L(`${n} worked ${days(row.days)} ${p} (${parts.join(', ')}).`, `${n} ${p} ${days(row.days)} aaya (${parts.join(', ')}).`, `${n} ${p} ${days(row.days)} आया (${parts.join(', ')})।`),
        share: true,
      };
    }

    case 'overtime': {
      if (!row.otHours) return { text: L(`${n} has no overtime ${p}.`, `${n} ka ${p} koi overtime nahi hai.`, `${n} का ${p} कोई ओवरटाइम नहीं है।`) };
      const h = hrs(row.otHours), pay = rupees(row.otPay), r = rupees(otRate(worker, project));
      return {
        text: L(`${n} did ${h} overtime ${p}: ${pay} (${r}/hour).`, `${n} ne ${p} ${h} overtime kiya: ${pay} (${r}/ghanta).`, `${n} ने ${p} ${h} ओवरटाइम किया: ${pay} (${r}/घंटा)।`),
        share: true,
      };
    }

    case 'wage': {
      const w = rupees(wageOn(worker)), r = rupees(otRate(worker, project));
      const next = upcomingRate(worker);
      const later = next ? L(` From ${shortDate(next.from)}: ${rupees(next.wage)}.`, ` ${shortDate(next.from)} se ${rupees(next.wage)}.`, ` ${shortDate(next.from)} से ${rupees(next.wage)}।`) : '';
      return { text: L(`${n}'s daily wage is ${w}. Overtime ${r} per hour.`, `${n} ki dihadi ${w} hai. Overtime ${r} per ghanta.`, `${n} की दिहाड़ी ${w} है। ओवरटाइम ${r} प्रति घंटा।`) + later };
    }

    case 'count': {
      const s = summaryForDay(project, q.date);
      const when = dayLabel(q.date);
      if (!s.present && !s.half && !s.absent) return { text: L(`${when}: attendance not marked yet.`, `${when} ki haazri abhi nahi lagi.`, `${when} की हाज़िरी अभी नहीं लगी।`) };
      return { text: L(`${when}: ${s.present} full day, ${s.half} half day, ${s.absent} absent.`, `${when}: ${s.present} poore din, ${s.half} aadha din, ${s.absent} nahi aaye.`, `${when}: ${s.present} पूरे दिन, ${s.half} आधा दिन, ${s.absent} नहीं आए।`) };
    }

    case 'team_size': {
      const c = project.workers.length;
      return { text: L(`${project.name} has ${c} ${c === 1 ? 'worker' : 'workers'}.`, `${project.name} pe ${c} labour ${c === 1 ? 'hai' : 'hain'}.`, `${project.name} पर ${c} लेबर ${c === 1 ? 'है' : 'हैं'}।`) };
    }

    case 'total_due': {
      const t = totals(hisaabRows(project, range));
      const e = rupees(t.earned), g = rupees(t.advance + t.paid), d = rupees(t.due);
      return {
        text: L(`${P}: ${d} still to pay in total (earned ${e}, paid ${g}).`, `${P} kul ${d} dena baaki hai (kamaya ${e}, diya ${g}).`, `${P} कुल ${d} देना बाकी है (कमाया ${e}, दिया ${g})।`),
        share: true,
      };
    }

    case 'when_advance':
    case 'when_paid': {
      const adv = q.type === 'when_advance';
      const list = (adv ? project.advances : project.payments)
        .filter((x) => x.workerId === worker.id)
        .sort((a, b) => b.date.localeCompare(a.date));
      if (!list.length) {
        return { text: adv
          ? L(`${n} hasn't been given an advance yet.`, `${n} ko abhi tak advance nahi diya.`, `${n} को अभी तक एडवांस नहीं दिया।`)
          : L(`${n} hasn't been paid yet.`, `${n} ko abhi tak paise nahi diye.`, `${n} को अभी तक पैसे नहीं दिए।`) };
      }
      const d = shortDate(list[0].date), a = rupees(list[0].amount);
      return {
        text: adv
          ? L(`${n}'s last advance was ${a} on ${d}.`, `${n} ko aakhri advance ${d} ko ${a} diya tha.`, `${n} को आखिरी एडवांस ${d} को ${a} दिया था।`)
          : L(`${n} was last paid ${a} on ${d}.`, `${n} ko aakhri paise ${d} ko ${a} diye the.`, `${n} को आखिरी पैसे ${d} को ${a} दिए थे।`),
        items: list.length > 1 ? list.slice(0, 8).map((x) => `${shortDate(x.date)}: ${rupees(x.amount)}`) : undefined,
      };
    }

    case 'last_seen': {
      const dates = Object.keys(project.attendance).sort().reverse();
      const last = dates.find((d) => ['present', 'half'].includes(project.attendance[d][worker.id]));
      if (!last) return { text: L(`No attendance for ${n} yet.`, `${n} ki koi haazri nahi lagi hai.`, `${n} की कोई हाज़िरी नहीं लगी है।`) };
      const today = last === todayKey(), yest = last === addDays(todayKey(), -1), d = shortDate(last);
      return { text: L(
        `${n} last came ${today ? 'today' : yest ? 'yesterday' : `on ${d}`}.`,
        `${n} aakhri baar ${today ? 'aaj' : yest ? 'kal' : `${d} ko`} aaya tha.`,
        `${n} आखिरी बार ${today ? 'आज' : yest ? 'कल' : `${d} को`} आया था।`) };
    }

    case 'dates_status': {
      const dates = datesFor(project, worker.id, q.status, range);
      if (!dates.length) {
        const none = {
          absent: L(`${n} took no leave ${p}.`, `${n} ne ${p} ek bhi din chhutti nahi li.`, `${n} ने ${p} एक भी दिन छुट्टी नहीं ली।`),
          half: L(`${n} did no half days ${p}.`, `${n} ${p} kabhi aadha din nahi aaya.`, `${n} ${p} कभी आधा दिन नहीं आया।`),
          overtime: L(`${n} did no overtime ${p}.`, `${n} ne ${p} koi overtime nahi kiya.`, `${n} ने ${p} कोई ओवरटाइम नहीं किया।`),
        }[q.status];
        return { text: none };
      }
      const c = days(dates.length);
      const text = {
        absent: L(`${n} was absent ${c} ${p}.`, `${n} ${p} ${c} nahi aaya.`, `${n} ${p} ${c} नहीं आया।`),
        half: L(`${n} did a half day ${c} ${p}.`, `${n} ${p} ${c} aadha din aaya.`, `${n} ${p} ${c} आधा दिन आया।`),
        overtime: L(`${n} did overtime ${c} ${p}.`, `${n} ne ${p} ${c} overtime kiya.`, `${n} ने ${p} ${c} ओवरटाइम किया।`),
      }[q.status];
      return {
        text,
        items: dates.slice(0, 12).map((d) => (q.status === 'overtime' ? `${shortDate(d)}: ${hrs(project.overtime[d][worker.id])}` : shortDate(d))),
      };
    }

    case 'who':
      return whoAnswer(q, project);

    case 'top':
      return topAnswer(q, project);

    default:
      return { text: L("Didn't understand.", 'Samajh nahi aaya.', 'समझ नहीं आया।') };
  }
}

function datesFor(project, workerId, status, range) {
  const inRange = (d) => d >= range.from && d <= range.to;
  if (status === 'overtime') {
    return Object.keys(project.overtime || {}).filter((d) => inRange(d) && project.overtime[d][workerId] > 0).sort().reverse();
  }
  return Object.keys(project.attendance).filter((d) => inRange(d) && project.attendance[d][workerId] === status).sort().reverse();
}

const WHO_LABEL = {
  absent: () => L('absent', 'nahi aaye', 'नहीं आए'),
  half: () => L('half day', 'aadha din aaye', 'आधा दिन आए'),
  present: () => L('came', 'aaye', 'आए'),
  overtime: () => L('overtime', 'overtime', 'ओवरटाइम'),
  advance: () => L('took advance', 'advance liya', 'एडवांस लिया'),
  due: () => L('owed money', 'baaki', 'बाकी'),
};

// "Kaun kaun nahi aaya", "Who has overtime" — on one day, or over a week/month.
function whoAnswer(q, project) {
  const name = (id) => project.workers.find((w) => w.id === id)?.name;
  const label = WHO_LABEL[q.status]();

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
      if (!marked && ['absent', 'half', 'present'].includes(q.status)) {
        return { text: L(`${when}: attendance not marked yet.`, `${when} ki haazri abhi nahi lagi.`, `${when} की हाज़िरी अभी नहीं लगी।`) };
      }
      return { text: `${when} ${NONE[q.status]()}${dot()}` };
    }
    return { text: `${when} ${label}: ${people(items.length)}${dot()}`, items };
  }

  const rows = hisaabRows(project, periodRange(q.period));
  const period = PERIOD_LABEL[q.period];
  const pick = {
    overtime: (r) => r.otHours && `${r.worker.name}: ${hrs(r.otHours)} (${rupees(r.otPay)})`,
    absent: (r) => r.absent && `${r.worker.name}: ${days(r.absent)}`,
    half: (r) => r.half && `${r.worker.name}: ${days(r.half)}`,
    present: (r) => r.days && `${r.worker.name}: ${days(r.days)}`,
    advance: (r) => r.advance && `${r.worker.name}: ${rupees(r.advance)}`,
    due: (r) => r.due > 0 && `${r.worker.name}: ${rupees(r.due)}`,
  }[q.status];
  const items = rows.map(pick).filter(Boolean);
  if (!items.length) return { text: `${period} ${NONE[q.status]()}${dot()}` };
  return { text: `${period} ${label}: ${people(items.length)}${dot()}`, items };
}

// "Sabse zyada chhutti kisne li" / "Who took the most leave" — top 3 by a measure.
function topAnswer(q, project) {
  const rows = hisaabRows(project, periodRange(q.period));
  const by = {
    absent: [(r) => r.absent, (r) => L(`${r.absent} leave`, `${r.absent} chhutti`, `${r.absent} छुट्टी`), L('leave', 'chhutti', 'छुट्टी')],
    overtime: [(r) => r.otHours, (r) => `${hrs(r.otHours)} OT`, L('overtime', 'overtime', 'ओवरटाइम')],
    advance: [(r) => r.advance, (r) => L(`${rupees(r.advance)} advance`, `${rupees(r.advance)} advance`, `${rupees(r.advance)} एडवांस`), L('advance', 'advance', 'एडवांस')],
    due: [(r) => r.due, (r) => L(`${rupees(r.due)} due`, `${rupees(r.due)} baaki`, `${rupees(r.due)} बाकी`), L('due', 'baaki', 'बाकी')],
    days: [(r) => r.days, (r) => days(r.days), L('days worked', 'din kaam', 'दिन काम')],
  }[q.metric];
  const [value, fmt, word] = by;
  const ranked = rows.filter((r) => value(r) > 0).sort((a, b) => value(b) - value(a));
  const period = PERIOD_LABEL[q.period];
  if (!ranked.length) return { text: L(`${period}: nothing to show.`, `${period} kisi ka ${q.metric === 'days' ? 'kaam' : word} nahi hai.`, `${period} किसी का ${q.metric === 'days' ? 'काम' : word} नहीं है।`) };
  const top = `${ranked[0].worker.name} (${fmt(ranked[0])})`;
  return {
    text: L(`${period}, most ${word}: ${top}.`, `${period} sabse zyada ${word}: ${top}.`, `${period} सबसे ज़्यादा ${word}: ${top}।`),
    items: ranked.slice(0, 3).map((r, i) => `${i + 1}. ${r.worker.name}: ${fmt(r)}`),
  };
}
