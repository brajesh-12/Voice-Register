// App state: projects + UI flags, saved in localStorage for the prototype.
// (The Express + Mongo backend replaces this in the next step.)
import { useEffect, useRef, useState } from 'react';
import { uid } from './sample.js';

const KEY = 'voice-register-v1';
const initial = { projects: [], activeId: null, tutorialDone: false, lang: null };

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
  // The register as it was before the last change, so one tap can undo it.
  const last = useRef(null);

  const updateActive = (fn) =>
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => {
        if (p.id !== s.activeId) return p;
        last.current = p;
        return fn(structuredClone(p));
      }),
    }));

  return {
    state,
    active,
    addProject: (project) =>
      setState((s) => ({ ...s, projects: [...s.projects, project], activeId: project.id })),
    setActive: (id) => setState((s) => ({ ...s, activeId: id })),
    setLang: (lang) => setState((s) => ({ ...s, lang })),
    finishTutorial: () => setState((s) => ({ ...s, tutorialDone: true })),
    applyOps: (ops) => updateActive((p) => applyOps(p, ops)),
    setStatus: (date, workerId, status) =>
      updateActive((p) => applyOps(p, [{ type: 'set', date, workerId, status }])),
    setDay: (date, workerId, status, hours, advance = 0) =>
      updateActive((p) => applyOps(p, [
        { type: 'set', date, workerId, status },
        ...(status === 'present' ? [{ type: 'overtime', date, workerId, hours }] : []),
        ...(advance > 0 ? [{ type: 'advance', date, workerId, amount: advance }] : []),
      ])),
    removeAdvance: (id) => updateActive((p) => applyOps(p, [{ type: 'remove_advance', id }])),
    setOtRate: (scope, workerId, rate) =>
      updateActive((p) => applyOps(p, [{ type: 'ot_rate', scope, workerId, rate }])),
    undo: () => {
      const before = last.current;
      if (!before) return;
      last.current = null;
      setState((s) => ({ ...s, projects: s.projects.map((p) => (p.id === before.id ? before : p)) }));
    },
    // from = 'YYYY-MM-DD' keeps older days at the old wage; from = null fixes every day
    updateWorker: (workerId, name, wage, from = null) =>
      updateActive((p) => applyOps(p, [
        { type: 'edit_worker', workerId, name },
        ...(wage ? [{ type: 'wage_change', workerId, wage, from }] : []),
      ])),
    removeWorker: (workerId) => updateActive((p) => applyOps(p, [{ type: 'remove_worker', workerId }])),
    reset: () => setState((s) => ({ ...initial, lang: s.lang })), // keep the chosen language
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
      // overtime only goes with a full day
      if (op.status !== 'present') delete p.overtime?.[op.date]?.[op.workerId];
    } else if (op.type === 'overtime') {
      const ot = ((p.overtime ||= {})[op.date] ||= {});
      if (op.hours > 0) ot[op.workerId] = op.hours;
      else delete ot[op.workerId];
      // overtime means a full day of work
      const day = (p.attendance[op.date] ||= {});
      if (op.hours > 0) day[op.workerId] = 'present';
    } else if (op.type === 'ot_rate') {
      // rate: null = back to auto. scope "worker" or "site".
      const rate = op.rate > 0 ? op.rate : undefined;
      if (op.scope === 'site') {
        p.otRate = rate;
        p.workers.forEach((w) => { delete w.otRate; }); // one rate for everyone
      } else {
        const w = p.workers.find((x) => x.id === op.workerId);
        if (w) w.otRate = rate;
      }
    } else if (op.type === 'advance') {
      p.advances.push({ id: uid('a'), workerId: op.workerId, date: op.date, amount: op.amount });
    } else if (op.type === 'remove_advance') {
      p.advances = p.advances.filter((a) => a.id !== op.id);
    } else if (op.type === 'payment') {
      p.payments.push({ id: uid('pay'), workerId: op.workerId, date: op.date, amount: op.amount });
    } else if (op.type === 'add_worker') {
      p.workers.push({ id: uid('w'), name: op.name, wage: op.wage, aliases: [] });
    } else if (op.type === 'edit_worker') {
      const w = p.workers.find((x) => x.id === op.workerId);
      if (w && op.name) w.name = op.name;
    } else if (op.type === 'wage_change') {
      const w = p.workers.find((x) => x.id === op.workerId);
      if (!w) continue;
      if (!op.from) {
        // a correction: every day at the new wage
        w.wage = op.wage;
        w.rateChanges = [];
      } else {
        const others = (w.rateChanges || []).filter((c) => c.from !== op.from);
        w.rateChanges = [...others, { from: op.from, wage: op.wage }].sort((a, b) => a.from.localeCompare(b.from));
      }
    } else if (op.type === 'remove_worker') {
      // removes the person and everything recorded for them
      const id = op.workerId;
      p.workers = p.workers.filter((w) => w.id !== id);
      for (const day of Object.values(p.attendance)) delete day[id];
      for (const day of Object.values(p.overtime || {})) delete day[id];
      p.advances = p.advances.filter((a) => a.workerId !== id);
      p.payments = p.payments.filter((a) => a.workerId !== id);
    }
  }
  return p;
}
