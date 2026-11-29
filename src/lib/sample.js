import { addDays, monthKey, monthRange, todayKey } from './dates.js';
import { hisaabRows } from './hisaab.js';

let counter = 0;
export function uid(prefix = 'id') {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter}`;
}

const SAMPLE_WORKERS = [
  ['Ram', 700], ['Ramesh', 700], ['Rakesh', 700], ['Suresh', 650], ['Mohan', 650],
  ['Pappu', 600, ['Prakash']], ['Sonu', 600], ['Raju', 650], ['Vikram', 750],
  ['Dinesh', 600], ['Ajay', 650], ['Sunil', 700], ['Manoj', 600],
];

// A demo site with ~6 weeks of attendance, overtime and advances, so hisaab has real numbers.
export function sampleProject() {
  const workers = SAMPLE_WORKERS.map(([name, wage, aliases = []]) => ({
    id: uid('w'), name, wage, aliases,
  }));
  const today = todayKey();
  const attendance = {};
  const overtime = {};
  for (let i = 45; i >= 1; i--) {
    const date = addDays(today, -i);
    const [y, m, d] = date.split('-').map(Number);
    if (new Date(y, m - 1, d).getDay() === 0) continue; // Sunday: site band
    attendance[date] = {};
    workers.forEach((w, idx) => {
      const r = (idx * 7 + i * 3) % 10;
      attendance[date][w.id] = r === 0 ? 'absent' : r === 1 ? 'half' : 'present';
      // some overtime on busy days
      if (r === 5 || r === 8) (overtime[date] ||= {})[w.id] = ((idx + i) % 3) + 1;
    });
  }
  const byName = (n) => workers.find((w) => w.name === n).id;
  const project = {
    id: uid('p'),
    name: 'Sector 21 site',
    type: 'labour',
    workers,
    attendance,
    overtime,
    advances: [
      { id: uid('a'), workerId: byName('Suresh'), date: addDays(today, -2), amount: 500 },
      { id: uid('a'), workerId: byName('Mohan'), date: addDays(today, -3), amount: 1000 },
      { id: uid('a'), workerId: byName('Raju'), date: addDays(today, -12), amount: 1500 },
      { id: uid('a'), workerId: byName('Vikram'), date: addDays(today, -33), amount: 2000 },
      { id: uid('a'), workerId: byName('Sonu'), date: addDays(today, -38), amount: 800 },
    ],
    payments: [],
  };
  settlePastMonths(project);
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
