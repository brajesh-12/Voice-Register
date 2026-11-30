import { addDays, monthKey, monthRange, todayKey } from './dates.js';
import { hisaabRows } from './hisaab.js';

let counter = 0;
export function uid(prefix = 'id') {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter}`;
}

// name, starting daily wage, aliases, habits: chance of leave, of a half day, of overtime
const SAMPLE_WORKERS = [
  ['Ram', 700, [], 0.04, 0.03, 0.22],
  ['Ramesh', 700, [], 0.03, 0.02, 0.30],
  ['Rakesh', 700, [], 0.12, 0.05, 0.10],
  ['Suresh', 650, [], 0.06, 0.06, 0.15],
  ['Mohan', 650, [], 0.14, 0.04, 0.08],
  ['Pappu', 600, ['Prakash'], 0.08, 0.08, 0.12],
  ['Sonu', 600, [], 0.10, 0.03, 0.18],
  ['Raju', 650, [], 0.05, 0.02, 0.26],
  ['Vikram', 700, [], 0.04, 0.03, 0.20],
  ['Dinesh', 600, [], 0.07, 0.05, 0.14],
  ['Ajay', 650, [], 0.09, 0.04, 0.10],
  ['Sunil', 700, [], 0.05, 0.03, 0.16],
  ['Manoj', 600, [], 0.11, 0.07, 0.06],
];

// Small seeded random numbers, so the sample is the same every time it is loaded.
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}

// A demo site with ~3 months of history up to yesterday (today is left for the demo):
// every day fully marked (the site runs 7 days; people take leave as needed), own habits, one festival day,
// advances across the months, a wage change, and past months settled.
export function sampleProject() {
  const workers = SAMPLE_WORKERS.map(([name, wage, aliases]) => ({ id: uid('w'), name, wage, aliases }));
  const habits = Object.fromEntries(SAMPLE_WORKERS.map(([name, , , leave, half, ot]) => [name, { leave, half, ot }]));
  const byName = (n) => workers.find((w) => w.name === n).id;
  const today = todayKey();
  const [ty, tm] = today.split('-').map(Number);
  // from the 1st of the month two months back (e.g. 1 Sep when today is in Nov)
  const start = `${tm <= 2 ? ty - 1 : ty}-${String(((tm + 9) % 12) + 1).padStart(2, '0')}-01`;
  const festival = addDays(today, -40); // most people off that day

  const attendance = {};
  const overtime = {};
  for (let date = start; date < today; date = addDays(date, 1)) {
    const day = {};
    workers.forEach((w) => {
      const r = seeded(`${w.name}|${date}`);
      const h = habits[w.name];
      if (date === festival) { day[w.id] = r() < 0.25 ? 'present' : 'absent'; return; }
      const x = r();
      day[w.id] = x < h.leave ? 'absent' : x < h.leave + h.half ? 'half' : 'present';
      if (day[w.id] === 'present' && r() < h.ot) (overtime[date] ||= {})[w.id] = 1 + Math.floor(r() * 3);
    });
    attendance[date] = day;
  }

  // Yesterday: every worker marked, with a bit of everything to show
  const yesterday = addDays(today, -1);
  attendance[yesterday][byName('Mohan')] = 'absent';
  attendance[yesterday][byName('Pappu')] = 'half';
  (overtime[yesterday] ||= {})[byName('Ram')] = 2;
  delete overtime[yesterday][byName('Mohan')];
  delete overtime[yesterday][byName('Pappu')];

  // Advances: a few each month, round amounts; recent ones for the demo questions
  const advances = [];
  const give = (name, daysAgo, amount) => {
    const date = addDays(today, -daysAgo);
    if (date >= start) advances.push({ id: uid('a'), workerId: byName(name), date, amount });
  };
  [['Raju', 80, 1000], ['Mohan', 74, 500], ['Sonu', 66, 800], ['Vikram', 58, 1500], ['Pappu', 51, 700],
   ['Suresh', 45, 1000], ['Manoj', 37, 600], ['Rakesh', 30, 1200], ['Sonu', 26, 500], ['Raju', 19, 1500],
   ['Dinesh', 12, 800], ['Mohan', 3, 1000], ['Suresh', 1, 500]].forEach(([n, ago, amt]) => give(n, ago, amt));

  // Vikram's wage went up mid-month (the 16th, or 10 days ago early in a month), so his hisaab shows both rates
  const raise = Number(today.slice(8)) > 16 ? `${today.slice(0, 8)}16` : addDays(today, -10);
  workers.find((w) => w.name === 'Vikram').rateChanges = [{ from: raise, wage: 750 }];

  const project = {
    id: uid('p'),
    name: 'Sector 21 site',
    type: 'labour',
    workers,
    attendance,
    overtime,
    advances,
    payments: [],
  };
  settlePastMonths(project);
  // this month: one part-payment so "Diya" isn't only advances
  project.payments.push({ id: uid('pay'), workerId: byName('Ram'), date: addDays(today, -8), amount: 3000 });
  return project;
}

// Past months are fully paid: at month end each worker gets what they earned
// minus advances, so Diya = Kamaya and Baaki = 0. The current month stays open.
function settlePastMonths(project) {
  const current = monthKey();
  const months = [...new Set(Object.keys(project.attendance).map((d) => monthKey(d)))].filter((m) => m < current);
  for (const mk of months) {
    const range = monthRange(mk);
    for (const row of hisaabRows(project, range)) {
      if (row.due > 0) {
        project.payments.push({ id: uid('pay'), workerId: row.worker.id, date: range.to, amount: row.due });
      }
    }
  }
}

export function emptyProject(name, workers) {
  return {
    id: uid('p'),
    name,
    type: 'labour',
    workers: workers.map((w) => ({ id: uid('w'), aliases: [], ...w })),
    attendance: {},
    overtime: {},
    advances: [],
    payments: [],
  };
}
