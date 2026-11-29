import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { monthKey } from '../lib/dates.js';
import { locale, t } from '../lib/i18n.js';

// "Jan" / "जन॰" in the app's language
const monthName = (i) => new Date(2026, i, 1).toLocaleDateString(locale(), { month: 'short' });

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
          <h2>{t('pick_month')}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t('close')}><X size={18} /></button>
        </div>
        <div className="year-bar">
          <button className="icon-btn" onClick={() => setYear(year - 1)} aria-label={t('prev_year')}><ChevronLeft size={20} /></button>
          <b>{year}</b>
          <button className="icon-btn" disabled={year >= thisYear} onClick={() => setYear(year + 1)} aria-label={t('next_year')}><ChevronRight size={20} /></button>
        </div>
        <div className="month-grid">
          {Array.from({ length: 12 }, (_, i) => {
            const mk = `${year}-${String(i + 1).padStart(2, '0')}`;
            return (
              <button
                key={mk}
                className={`${mk === value ? 'on' : ''} ${mk === current ? 'now' : ''}`}
                disabled={mk > current}
                onClick={() => { onPick(mk); onClose(); }}
              >
                {monthName(i)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
