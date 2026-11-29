import { hisaabRows, rupees, shareText, totals, whatsappLink } from '../lib/hisaab.js';
import { periodRange, PERIOD_LABEL } from '../lib/dates.js';

// Wage statement with manual filters. Voice questions set the same filters.
export default function Hisaab({ project, filter, setFilter }) {
  const rows = hisaabRows(project, { ...periodRange(filter.period), workerId: filter.workerId });
  const t = totals(rows);

  return (
    <>
      <h1>Hisaab</h1>

      <div className="row" style={{ flexWrap: 'wrap' }}>
        {Object.entries(PERIOD_LABEL).map(([key, label]) => (
          <button key={key} className={`chip ${filter.period === key ? 'active' : ''}`} onClick={() => setFilter({ ...filter, period: key })}>
            {label}
          </button>
        ))}
        <select className="project-select" value={filter.workerId || ''} onChange={(e) => setFilter({ ...filter, workerId: e.target.value || null })}>
          <option value="">Sab log</option>
          {project.workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      <div className="stats">
        <div className="stat"><b>{rupees(t.earned)}</b><span>Kamaya</span></div>
        <div className="stat"><b>{rupees(t.advance + t.paid)}</b><span>Diya</span></div>
        <div className="stat"><b style={{ color: 'var(--green)' }}>{rupees(t.due)}</b><span>Baaki</span></div>
      </div>

      <div className="card" style={{ padding: 8 }}>
        <table className="table">
          <thead>
            <tr><th>Naam</th><th className="num">Din</th><th className="num">Kamaya</th><th className="num">Diya</th><th className="num">Baaki</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.worker.id}>
                <td><b>{r.worker.name}</b></td>
                <td className="num">{r.days}</td>
                <td className="num">{rupees(r.earned)}</td>
                <td className="num">{rupees(r.advance + r.paid)}</td>
                <td className="num due">{rupees(r.due)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <a className="btn btn-primary btn-block" style={{ textDecoration: 'none' }} href={whatsappLink(shareText(project, rows, PERIOD_LABEL[filter.period]))} target="_blank" rel="noreferrer">
        WhatsApp pe bhejo
      </a>
    </>
  );
}
