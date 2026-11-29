// App state: projects + UI flags, saved in localStorage for the prototype.
// (The Express + Mongo backend replaces this in the next step.)
import { useEffect, useState } from 'react';
import { uid } from './sample.js';

const KEY = 'voice-register-v1';
const initial = { projects: [], activeId: null, tutorialDone: false };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...initial, ...JSON.parse(raw) } : initial;
  } catch {
    return initial;
  }
}

export function useStore() {
  const [state, setState] = useState(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  }, [state]);

  const active = state.projects.find((p) => p.id === state.activeId) || null;

  const updateActive = (fn) =>
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => (p.id === s.activeId ? fn(structuredClone(p)) : p)),
    }));

  return {
    state,
    active,
    addProject: (project) =>
      setState((s) => ({ ...s, projects: [...s.projects, project], activeId: project.id })),
    setActive: (id) => setState((s) => ({ ...s, activeId: id })),
    finishTutorial: () => setState((s) => ({ ...s, tutorialDone: true })),
    applyOps: (ops) => updateActive((p) => applyOps(p, ops)),
    setStatus: (date, workerId, status) =>
      updateActive((p) => applyOps(p, [{ type: 'set', date, workerId, status }])),
    setDay: (date, workerId, status, hours) =>
      updateActive((p) => applyOps(p, [
        { type: 'set', date, workerId, status },
        ...(status === 'absent' ? [] : [{ type: 'overtime', date, workerId, hours }]),
      ])),
    reset: () => setState(initial),
  };
}

// Applies confirmed operations to a project copy. Mirrors server/logic/apply.js.
export function applyOps(p, ops) {
  for (const op of ops) {
    if (op.type === 'all_except') {
      const day = (p.attendance[op.date] ||= {});
      for (const w of p.workers) {
        day[w.id] = op.absent.includes(w.id) ? 'absent' : op.half.includes(w.id) ? 'half' : 'present';
      }
    } else if (op.type === 'set') {
      (p.attendance[op.date] ||= {})[op.workerId] = op.status;
      if (op.status === 'absent') delete p.overtime?.[op.date]?.[op.workerId];
    } else if (op.type === 'overtime') {
      const ot = ((p.overtime ||= {})[op.date] ||= {});
      if (op.hours > 0) ot[op.workerId] = op.hours;
      else delete ot[op.workerId];
      // overtime means they came: mark present if nothing was marked yet
      const day = (p.attendance[op.date] ||= {});
      if (op.hours > 0 && (!day[op.workerId] || day[op.workerId] === 'absent')) day[op.workerId] = 'present';
    } else if (op.type === 'advance') {
      p.advances.push({ id: uid('a'), workerId: op.workerId, date: op.date, amount: op.amount });
    } else if (op.type === 'payment') {
      p.payments.push({ id: uid('pay'), workerId: op.workerId, date: op.date, amount: op.amount });
    } else if (op.type === 'add_worker') {
      p.workers.push({ id: uid('w'), name: op.name, wage: op.wage, aliases: [] });
    }
  }
  return p;
}
