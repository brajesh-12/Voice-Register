// Facts for open questions in AI mode ("Kis din sabse kam log aaye?",
// "Ram ne October mein zyada kamaya ya November mein?").
// Every number here is calculated by our own code (hisaab.js). The AI only
// reads these tables to find the answer; it never adds up wages itself.

import { hisaabRows, otRate, wageOn } from './hisaab.js';
import { addDays, monthKey, monthRange, periodRange, todayKey, weekStart } from './dates.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (mk) => `${MONTHS[Number(mk.slice(5, 7)) - 1]} ${mk.slice(0, 4)}`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayName = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()];
};

function table(project, range) {
  const rows = hisaabRows(project, range);
  const lines = rows.map((r) =>
    `${r.worker.name} | ${r.present} | ${r.half} | ${r.absent} | ${r.days} | ${r.otHours} | ${r.otPay} | ${r.earned} | ${r.advance} | ${r.paid} | ${r.due}`);
  const sum = (k) => rows.reduce((x, r) => x + r[k], 0);
  lines.push(`ALL WORKERS | ${sum('present')} | ${sum('half')} | ${sum('absent')} | ${sum('days')} | ${sum('otHours')} | ${sum('otPay')} | ${sum('earned')} | ${sum('advance')} | ${sum('paid')} | ${sum('due')}`);
  return lines.join('\n');
}

export function buildFacts(project) {
  const today = todayKey();
  const out = [];
  const name = (id) => project.workers.find((w) => w.id === id)?.name || '?';

  out.push(`SITE: ${project.name}`);
  out.push(`TODAY: ${today} (${dayName(today)}). Weeks start on Monday (this week started ${weekStart(today)}).`);
  out.push('WORKERS (name: daily wage ₹, overtime ₹ per hour):');
  for (const w of project.workers) {
    const history = (w.rateChanges || []).map((c) => `₹${c.wage} from ${c.from}`).join(', ');
    out.push(`- ${w.name}: ₹${wageOn(w)}/day today, overtime ₹${otRate(w, project)}/hour` + (history ? ` (started at ₹${w.wage}; changes: ${history}; each day is paid at the rate of that day)` : ''));
  }

  // Per-period statements. Columns are the same everywhere.
  const head = 'name | full days | half days | absent days | days counted | overtime hours | overtime ₹ | earned ₹ | advance ₹ | paid ₹ | due ₹';
  const periods = [['THIS WEEK', periodRange('week')], ['LAST WEEK', periodRange('last_week')]];
  const months = new Set(Object.keys(project.attendance).map((d) => d.slice(0, 7)));
  months.add(monthKey());
  for (const mk of [...months].sort().reverse().slice(0, 6)) {
    periods.push([`MONTH ${monthName(mk)}${mk === monthKey() ? ' (this month, till today)' : ''}`, monthRange(mk)]);
  }
  periods.push(['SINCE THE START', { from: '0000-01-01', to: today }]);
  for (const [label, range] of periods) {
    out.push('', `${label} (${range.from > '0000' ? range.from : 'start'} to ${range.to}):`, head, table(project, range));
  }

  // Day by day for the last 6 weeks: who was absent / half / on overtime.
  out.push('', 'DAY BY DAY (most recent first; a day not listed had no attendance marked, e.g. Sunday):');
  for (let i = 0, d = today; i < 42; i++, d = addDays(d, -1)) {
    const day = project.attendance[d];
    if (!day || !Object.keys(day).length) continue;
    const by = (s) => Object.keys(day).filter((id) => day[id] === s).map(name);
    const ot = Object.entries(project.overtime?.[d] || {}).filter(([, h]) => h > 0).map(([id, h]) => `${name(id)} ${h}h`);
    out.push(`${d} ${dayName(d)}: ${by('present').length} full, ${by('half').length} half, ${by('absent').length} absent` +
      (by('absent').length ? ` | absent: ${by('absent').join(', ')}` : '') +
      (by('half').length ? ` | half: ${by('half').join(', ')}` : '') +
      (ot.length ? ` | overtime: ${ot.join(', ')}` : ''));
  }

  // Every advance and payment.
  out.push('', 'ADVANCES (date, name, ₹):');
  for (const a of [...project.advances].sort((x, y) => y.date.localeCompare(x.date))) out.push(`${a.date} ${name(a.workerId)} ${a.amount}`);
  out.push('', 'WAGE PAYMENTS (date, name, ₹):');
  for (const p of [...project.payments].sort((x, y) => y.date.localeCompare(x.date))) out.push(`${p.date} ${name(p.workerId)} ${p.amount}`);

  return out.join('\n');
}
