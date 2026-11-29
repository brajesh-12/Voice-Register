import { useEffect, useState } from 'react';
import { Filter, Lightbulb, Mic, Minus, Plus, Search, Timer, X } from 'lucide-react';
import { Avatar } from '../components/Art.jsx';
import { dayStatus, otRate, overtimeHours, summaryForDay, rupees } from '../lib/hisaab.js';
import { prettyDate, todayKey } from '../lib/dates.js';
import { EXAMPLES } from '../lib/examples.js';

const NEXT = { null: 'present', present: 'absent', absent: 'half', half: 'present' };
const LABEL = { present: 'Present', absent: 'Nahi aaya', half: 'Aadha din' };
const FILTERS = [
  ['all', 'Sab'],
  ['present', 'Present'],
  ['absent', 'Nahi aaye'],
  ['half', 'Aadha din'],
  ['none', 'Baaki'],
];

// The day's register: summary, search + filter, worker rows (tap a chip to change).
// The date itself is picked in the blue header (App.jsx).
export default function Register({ project, date, onSetStatus, onSetDay }) {
  const [editing, setEditing] = useState(null); // worker whose day is being edited
  const [hint, setHint] = useState(0);
  const [query, setQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [show, setShow] = useState('all');
  const s = summaryForDay(project, date);
  const marked = s.present + s.half + s.absent;

  useEffect(() => {
    const t = setInterval(() => setHint((h) => (h + 1) % EXAMPLES.length), 4000);
    return () => clearInterval(t);
  }, []);

  const advanceFor = (workerId) =>
    project.advances.filter((a) => a.workerId === workerId && a.date === date).reduce((x, a) => x + a.amount, 0);

  const q = query.trim().toLowerCase();
  const rows = project.workers.filter((w) => {
    if (q && !w.name.toLowerCase().includes(q)) return false;
    const st = dayStatus(project, date, w.id);
    if (show === 'all') return true;
    if (show === 'none') return !st;
    return st === show;
  });

  return (
    <>
      <div className="summary">
        <div><b>{s.present + s.half}/{s.total}</b><span>Present</span></div>
        <div><b className={s.absent ? 'bad' : ''}>{String(s.absent).padStart(2, '0')}</b><span>Absent</span></div>
        <div><b>{rupees(s.advances)}</b><span>Advance</span></div>
      </div>

      {marked === 0 && (
        <div className="callout">
          <Mic size={20} style={{ marginTop: 2 }} />
          <div>
            <b>{date === todayKey() ? 'Aaj ki haazri abhi baaki hai' : 'Is din ki haazri nahi lagi'}</b>
            <span className="small">Mic dabaiye aur boliye: "Aaj sab aaye, sirf … nahi aaye"</span>
          </div>
        </div>
      )}

      <div className="row" style={{ gap: 12 }}>
        <label className="search">
          <Search size={20} />
          <input placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button aria-label="Search saaf karo" onClick={() => setQuery('')}><X size={16} /></button>}
        </label>
        <button className={`filter-btn ${showFilter || show !== 'all' ? 'on' : ''}`} onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter}>
          <Filter size={20} />
          <span>Filter</span>
        </button>
      </div>

      {showFilter && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map(([key, label]) => (
            <button key={key} className={`chip filter ${show === key ? 'active' : ''}`} onClick={() => setShow(key)}>{label}</button>
          ))}
        </div>
      )}

      <div className="rows">
        {rows.map((w) => {
          const st = dayStatus(project, date, w.id);
          const adv = advanceFor(w.id);
          const ot = overtimeHours(project, date, w.id);
          return (
            <div className="person" key={w.id}>
              <button className="person-main" onClick={() => setEditing(w)} aria-label={`${w.name}: haazri aur overtime`}>
                <Avatar name={w.name} />
                <span className="name">
                  <b>{w.name}</b>
                  <span>
                    {rupees(w.wage)}/din{adv ? ` · advance ${rupees(adv)}` : ''}
                    {ot > 0 && <span className="ot-tag"><Timer size={12} /> {ot}h OT</span>}
                  </span>
                </span>
              </button>
              <button className={`chip ${st || ''}`} onClick={() => onSetStatus(date, w.id, NEXT[st])}>
                {st ? LABEL[st] : 'Mark karo'}
              </button>
            </div>
          );
        })}
        {!rows.length && <p className="muted small" style={{ textAlign: 'center', padding: 24 }}>Koi nahi mila.</p>}
      </div>

      <p className="hint row" style={{ justifyContent: 'center', gap: 6 }}>
        <Lightbulb size={14} /> Boliye: <b>"{EXAMPLES[hint].text}"</b>
      </p>

      {editing && (
        <DaySheet
          worker={editing}
          date={date}
          status={dayStatus(project, date, editing.id)}
          hours={overtimeHours(project, date, editing.id)}
          onSave={(status, hours) => { onSetDay(date, editing.id, status, hours); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

// One person's day: status + overtime hours, with the overtime pay shown live.
function DaySheet({ worker, date, status, hours, onSave, onClose }) {
  const [st, setSt] = useState(status || 'present');
  const [h, setH] = useState(hours);
  const rate = otRate(worker);
  const step = (d) => setH((x) => Math.max(0, Math.min(16, x + d)));

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="row spread">
          <div className="row">
            <Avatar name={worker.name} />
            <div><h2>{worker.name}</h2><p className="small muted">{prettyDate(date)} · {rupees(worker.wage)}/din</p></div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Band karo"><X size={18} /></button>
        </div>

        <span className="label">Haazri</span>
        <div className="segmented">
          {[['present', 'Present'], ['half', 'Aadha din'], ['absent', 'Nahi aaya']].map(([key, text]) => (
            <button key={key} className={st === key ? `on ${key}` : ''} onClick={() => { setSt(key); if (key === 'absent') setH(0); }}>{text}</button>
          ))}
        </div>

        <span className="label">Overtime</span>
        <div className={`stepper ${st === 'absent' ? 'off' : ''}`}>
          <button onClick={() => step(-1)} disabled={st === 'absent' || h <= 0} aria-label="Ek ghanta kam"><Minus size={20} /></button>
          <div>
            <b>{h} {h === 1 ? 'ghanta' : 'ghante'}</b>
            <span className="small muted">{h > 0 ? `${h} × ${rupees(rate)} = ${rupees(h * rate)}` : `${rupees(rate)} per ghanta`}</span>
          </div>
          <button onClick={() => step(1)} disabled={st === 'absent'} aria-label="Ek ghanta zyada"><Plus size={20} /></button>
        </div>

        <button className="btn btn-primary btn-block" onClick={() => onSave(st, h)}>Save karo</button>
      </div>
    </div>
  );
}
