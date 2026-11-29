import { useEffect, useState } from 'react';
import { MessageCircle, Search, X } from 'lucide-react';
import { hisaabRows, rupees, shareText, totals, whatsappLink } from '../lib/hisaab.js';
import { monthLabel, monthRange, periodRange, PERIOD_LABEL } from '../lib/dates.js';
import { t } from '../lib/i18n.js';

const SORTS = [
  ['naam', 'sort_name'],
  ['diya', 'sort_paid'],
  ['baaki', 'sort_due'],
  ['kamaya', 'sort_earned'],
];

const sorters = {
  naam: (a, b) => a.worker.name.localeCompare(b.worker.name),
  diya: (a, b) => b.advance + b.paid - (a.advance + a.paid),
  baaki: (a, b) => b.due - a.due,
  kamaya: (a, b) => b.earned - a.earned,
};

// Wage statement: this week / any month / all time, search, sort, share.
// Voice questions open this screen with a period and (optionally) a person.
// The month itself is picked in the blue header (App.jsx), like the date on the register.
export default function Hisaab({ project, filter, setFilter, month }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('naam');

  // A voice question like "Ram ka hisaab" arrives as filter.workerId → show it as a search.
  useEffect(() => {
    if (!filter.workerId) return;
    const w = project.workers.find((x) => x.id === filter.workerId);
    if (w) setQuery(w.name);
    setFilter({ ...filter, workerId: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter.workerId]);

  const range = filter.period === 'month' ? monthRange(month) : periodRange(filter.period);
  const label = filter.period === 'month' ? monthLabel(month) : PERIOD_LABEL[filter.period];

  // Exact name → just that person ("Ram" ≠ "Ramesh"); otherwise names starting with the text.
  const q = query.trim().toLowerCase();
  const exact = project.workers.some((w) => w.name.toLowerCase() === q);
  const matches = (name) => {
    const n = name.toLowerCase();
    return !q || (exact ? n === q : n.split(' ').some((part) => part.startsWith(q)));
  };
  const rows = hisaabRows(project, range)
    .filter((r) => matches(r.worker.name))
    .sort(sorters[sort]);
  const sum = totals(rows);

  // "Shuru se ab tak" (all time) only makes sense for one person's full account.
  const onePerson = q && rows.length === 1;
  useEffect(() => {
    // (wait while a voice hand-off is still filling in the search)
    if (filter.period === 'all' && !onePerson && !filter.workerId) setFilter({ ...filter, period: 'month' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onePerson, filter.period, filter.workerId]);
  const periods = [['week', t('p_week')], ['month', t('p_month')], ...(onePerson ? [['all', t('all_for', { name: rows[0].worker.name })]] : [])];

  return (
    <>
      <label className="search">
        <Search size={20} />
        <input placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && <button aria-label={t('clear_search')} onClick={() => setQuery('')}><X size={16} /></button>}
      </label>

      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
        {periods.map(([key, text]) => (
          <button key={key} className={`chip filter ${filter.period === key ? 'active' : ''}`} onClick={() => setFilter({ ...filter, period: key })}>
            {text}
          </button>
        ))}
      </div>

      <div className="stats">
        <div className="stat good"><b>{rupees(sum.earned)}</b><span>{t('earned')}</span></div>
        <div className="stat"><b>{rupees(sum.advance + sum.paid)}</b><span>{t('paid')}</span></div>
        <div className="stat bad"><b>{rupees(sum.due)}</b><span>{t('due')}</span></div>
      </div>

      <div className="row spread">
        <p className="small muted">{filter.period === 'month' ? '' : `${label} · `}{t('people_n', { n: rows.length })}</p>
        <label className="sort">
          <span className="small muted">{t('sort')}</span>
          <select className="select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('sort')}>
            {SORTS.map(([key, text]) => <option key={key} value={key}>{t(text)}</option>)}
          </select>
        </label>
      </div>

      <div className="list" style={{ padding: '2px 6px' }}>
        <table className="table">
          <thead>
            <tr><th>{t('col_name')}</th><th className="num">{t('col_days')}</th><th className="num">{t('earned')}</th><th className="num">{t('paid')}</th><th className="num">{t('due')}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.worker.id}>
                <td><b>{r.worker.name}</b></td>
                <td className="num">{r.days}{r.otHours > 0 && <small className="ot-sub">+{r.otHours}h OT</small>}</td>
                <td className="num earned">{rupees(r.earned)}</td>
                <td className="num muted">{rupees(r.advance + r.paid)}</td>
                <td className="num due">{rupees(r.due)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="muted small" style={{ textAlign: 'center', padding: 24 }}>{t('nobody')}</p>}
      </div>

      <a className={`btn btn-primary btn-block ${rows.length ? '' : 'disabled'}`} href={whatsappLink(shareText(project, rows, label))} target="_blank" rel="noreferrer">
        <MessageCircle size={18} /> {t('whatsapp')}
      </a>
    </>
  );
}
