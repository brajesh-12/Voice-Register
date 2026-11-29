import { addDays, todayKey } from './dates.js';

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

// A demo site with 5 past days of attendance, so hisaab has real numbers.
export function sampleProject() {
  const workers = SAMPLE_WORKERS.map(([name, wage, aliases = []]) => ({
    id: uid('w'), name, wage, aliases,
  }));
  const today = todayKey();
  const attendance = {};
  for (let i = 5; i >= 1; i--) {
    const date = addDays(today, -i);
    attendance[date] = {};
    workers.forEach((w, idx) => {
      const r = (idx * 7 + i * 3) % 10;
      attendance[date][w.id] = r === 0 ? 'absent' : r === 1 ? 'half' : 'present';
    });
  }
  const byName = (n) => workers.find((w) => w.name === n).id;
  return {
    id: uid('p'),
    name: 'Sector 21 site',
    type: 'labour',
    workers,
    attendance,
    advances: [
      { id: uid('a'), workerId: byName('Suresh'), date: addDays(today, -2), amount: 500 },
      { id: uid('a'), workerId: byName('Mohan'), date: addDays(today, -3), amount: 1000 },
    ],
    payments: [],
  };
}

export function emptyProject(name, workers) {
  return {
    id: uid('p'),
    name,
    type: 'labour',
    workers: workers.map((w) => ({ id: uid('w'), aliases: [], ...w })),
    attendance: {},
    advances: [],
    payments: [],
  };
}
