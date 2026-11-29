import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { monthKey } from '../lib/dates.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Jump straight to any month: pick a year, then tap a month. Future months are disabled.
export default function MonthPicker({ value, onPick, onClose }) {
  const current = monthKey();
  const [year, setYear] = useState(Number(value.slice(0, 4)));
  const thisYear = Number(current.slice(0, 4));

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="row spread">
          <h2>Mahina chuniye</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Band karo"><X size={18} /></button>
        </div>
        <div className="year-bar">
          <button className="icon-btn" onClick={() => setYear(year - 1)} aria-label="Pichla saal"><ChevronLeft size={20} /></button>
          <b>{year}</b>
          <button className="icon-btn" disabled={year >= thisYear} onClick={() => setYear(year + 1)} aria-label="Agla saal"><ChevronRight size={20} /></button>
        </div>
        <div className="month-grid">
          {MONTHS.map((name, i) => {
            const mk = `${year}-${String(i + 1).padStart(2, '0')}`;
            return (
              <button
                key={mk}
                className={`${mk === value ? 'on' : ''} ${mk === current ? 'now' : ''}`}
                disabled={mk > current}
                onClick={() => { onPick(mk); onClose(); }}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
