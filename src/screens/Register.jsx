import { useEffect, useState } from 'react';
import { dayStatus, summaryForDay, rupees } from '../lib/hisaab.js';
import { addDays, prettyDate, todayKey } from '../lib/dates.js';
import { EXAMPLES } from '../lib/examples.js';

const NEXT = { null: 'present', present: 'absent', absent: 'half', half: 'present' };
const LABEL = { present: 'Present', absent: 'Nahi aaya', half: 'Aadha din' };

// Today's register: summary, worker list (tap a chip to change), date switcher.
export default function Register({ project, onSetStatus }) {
  const [date, setDate] = useState(todayKey());
  const [hint, setHint] = useState(0);
  const s = summaryForDay(project, date);
  const marked = s.present + s.half + s.absent;

  useEffect(() => {
    const t = setInterval(() => setHint((h) => (h + 1) % EXAMPLES.length), 3500);
    return () => clearInterval(t);
  }, []);

  const advanceFor = (workerId) =>
    project.advances.filter((a) => a.workerId === workerId && a.date === date).reduce((x, a) => x + a.amount, 0);

  return (
    <>
      <div className="row spread">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Pichla din">‹</button>
        <div style={{ textAlign: 'center' }}>
          <b>{date === todayKey() ? 'Aaj' : prettyDate(date)}</b>
          <p className="small muted">{prettyDate(date)}</p>
        </div>
        <button className="icon-btn" disabled={date >= todayKey()} onClick={() => setDate(addDays(date, 1))} aria-label="Agla din">›</button>
      </div>

      <div className="stats">
        <div className="stat"><b>{s.present + s.half}/{s.total}</b><span>Present</span></div>
        <div className="stat"><b>{s.absent}</b><span>Nahi aaye</span></div>
        <div className="stat"><b>{rupees(s.advances)}</b><span>Advance</span></div>
      </div>

      {marked === 0 && (
        <div className="card" style={{ background: 'var(--accent-soft)', borderColor: 'transparent' }}>
          <b>Aaj ki haazri abhi baaki hai</b>
          <p className="small">Neeche mic dabaiye aur boliye: "Aaj sab aaye, sirf … nahi aaye"</p>
        </div>
      )}

      <div className="list">
        {project.workers.map((w) => {
          const st = dayStatus(project, date, w.id);
          const adv = advanceFor(w.id);
          return (
            <div className="worker" key={w.id}>
              <span className="avatar">{w.name[0]}</span>
              <span className="name">
                <b>{w.name}</b>
                <span className="small muted">{rupees(w.wage)}/din{adv ? ` · advance ${rupees(adv)}` : ''}</span>
              </span>
              <button className={`chip ${st || ''}`} onClick={() => onSetStatus(date, w.id, NEXT[st])}>
                {st ? LABEL[st] : 'Mark karo'}
              </button>
            </div>
          );
        })}
      </div>

      <p className="hint">Boliye: "{EXAMPLES[hint].text}"</p>
    </>
  );
}
