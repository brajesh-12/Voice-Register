import { useEffect, useState } from 'react';
import { Filter, HandCoins, Lightbulb, Mic, Minus, Pencil, Plus, Search, Timer, Trash2, Wallet, X } from 'lucide-react';
import { Avatar } from '../components/Art.jsx';
import { autoOtRate, dayStatus, HOURS_PER_DAY, otRate, otRateSource, overtimeHours, summaryForDay, rupees, upcomingRate, wageOn } from '../lib/hisaab.js';
import { addDays, prettyDate, shortDate, todayKey } from '../lib/dates.js';
import { examples } from '../lib/examples.js';
import { hours as hoursText, t } from '../lib/i18n.js';

const NEXT = { null: 'present', present: 'absent', absent: 'half', half: 'present' };
const LABEL = { present: 'st_present', absent: 'st_absent', half: 'st_half' };
const FILTERS = [
  ['all', 'f_all'],
  ['present', 'st_present'],
  ['absent', 'f_absent'],
  ['half', 'st_half'],
  ['none', 'f_pending'],
];

// The day's register: summary, search + filter, worker rows (tap a chip to change).
// The date itself is picked in the blue header (App.jsx).
export default function Register({ project, date, onSetStatus, onSetDay, onSetOtRate, onRemoveAdvance, onEditWorker, onRemoveWorker }) {
  const [editing, setEditing] = useState(null); // worker whose day is being edited
  const [hint, setHint] = useState(0);
  const [query, setQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [show, setShow] = useState('all');
  const s = summaryForDay(project, date);
  const marked = s.present + s.half + s.absent;

  useEffect(() => {
    const timer = setInterval(() => setHint((h) => h + 1), 4000);
    return () => clearInterval(timer);
  }, []);

  const advanceFor = (workerId) =>
    project.advances.filter((a) => a.workerId === workerId && a.date === date).reduce((x, a) => x + a.amount, 0);
  const paidFor = (workerId) =>
    project.payments.filter((a) => a.workerId === workerId && a.date === date).reduce((x, a) => x + a.amount, 0);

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
        <div><b>{s.present + s.half}/{s.total}</b><span>{t('stat_present')}</span></div>
        <div><b className={s.absent ? 'bad' : ''}>{String(s.absent).padStart(2, '0')}</b><span>{t('stat_absent')}</span></div>
        <div><b>{rupees(s.advances)}</b><span>{t('stat_advance')}</span></div>
      </div>

      {marked === 0 && (
        <div className="callout">
          <Mic size={20} style={{ marginTop: 2 }} />
          <div>
            <b>{date === todayKey() ? t('pending_today') : t('pending_day')}</b>
            <span className="small">{t('pending_hint')}</span>
          </div>
        </div>
      )}

      <div className="row" style={{ gap: 12 }}>
        <label className="search">
          <Search size={20} />
          <input placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button aria-label={t('clear_search')} onClick={() => setQuery('')}><X size={16} /></button>}
        </label>
        <button className={`filter-btn ${showFilter || show !== 'all' ? 'on' : ''}`} onClick={() => setShowFilter(!showFilter)} aria-expanded={showFilter}>
          <Filter size={20} />
          <span>{t('filter')}</span>
        </button>
      </div>

      {showFilter && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map(([key, label]) => (
            <button key={key} className={`chip filter ${show === key ? 'active' : ''}`} onClick={() => setShow(key)}>{t(label)}</button>
          ))}
        </div>
      )}

      <div className="rows">
        {rows.map((w) => {
          const st = dayStatus(project, date, w.id);
          const adv = advanceFor(w.id);
          const paid = paidFor(w.id);
          const ot = overtimeHours(project, date, w.id);
          return (
            <div className="person" key={w.id}>
              <button className="person-main" onClick={() => setEditing(w)} aria-label={t('edit_day', { name: w.name })}>
                <Avatar name={w.name} />
                <span className="name">
                  <b>{w.name}</b>
                  <span className="meta">
                    {t('wage_line', { amt: rupees(wageOn(w, date)) })}
                    {upcomingRate(w, date) && <span className="ot-tag">{t('wage_next', { amt: rupees(upcomingRate(w, date).wage), date: shortDate(upcomingRate(w, date).from) })}</span>}
                    {ot > 0 && <span className="ot-tag"><Timer size={12} /> {ot}h OT</span>}
                    {adv > 0 && <span className="ot-tag adv"><Wallet size={12} /> {rupees(adv)} {t('adv_short')}</span>}
                    {paid > 0 && <span className="ot-tag paid"><HandCoins size={12} /> +{rupees(paid)}</span>}
                  </span>
                </span>
              </button>
              <button className={`chip ${st || ''}`} onClick={() => onSetStatus(date, w.id, NEXT[st])}>
                {st ? t(LABEL[st]) : t('mark')}
              </button>
            </div>
          );
        })}
        {!rows.length && <p className="muted small" style={{ textAlign: 'center', padding: 24 }}>{t('nobody')}</p>}
      </div>

      <p className="hint row" style={{ justifyContent: 'center', gap: 6 }}>
        <Lightbulb size={14} /> {t('say_hint')} <b>"{examples()[hint % examples().length].text}"</b>
      </p>

      {editing && (
        <DaySheet
          project={project}
          worker={project.workers.find((w) => w.id === editing.id) || editing}
          onSetRate={onSetOtRate}
          advances={project.advances.filter((a) => a.workerId === editing.id && a.date === date)}
          onRemoveAdvance={onRemoveAdvance}
          onEditWorker={onEditWorker}
          onRemoveWorker={(id) => { onRemoveWorker(id); setEditing(null); }}
          date={date}
          status={dayStatus(project, date, editing.id)}
          hours={overtimeHours(project, date, editing.id)}
          onSave={(status, hours, advance) => { onSetDay(date, editing.id, status, hours, advance); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

// One person's day: status + overtime hours (full days only), with the pay shown live,
// and the overtime rate, which can be changed for this person or the whole site.
function DaySheet({ project, worker, date, status, hours, advances, onSave, onSetRate, onRemoveAdvance, onEditWorker, onRemoveWorker, onClose }) {
  const [person, setPerson] = useState(null); // { name, wage } while editing the worker
  const [advance, setAdvance] = useState('');
  const [st, setSt] = useState(status || 'present');
  const [h, setH] = useState(status === 'present' || !status ? hours : 0);
  const [editRate, setEditRate] = useState(false);
  const [rateText, setRateText] = useState('');
  const wage = wageOn(worker, date);
  const rate = otRate(worker, project, date);
  const source = otRateSource(worker, project);
  const canOt = st === 'present';
  const step = (d) => setH((x) => Math.max(0, Math.min(16, x + d)));
  const pick = (key) => { setSt(key); if (key !== 'present') setH(0); };
  const saveRate = (scope) => { onSetRate(scope, worker.id, Number(rateText)); setEditRate(false); setRateText(''); };

  const sourceText = {
    worker: t('src_worker', { name: worker.name }),
    site: t('src_site'),
    auto: t('src_auto', { n: HOURS_PER_DAY }),
  }[source];

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="row spread">
          <div className="row">
            <Avatar name={worker.name} />
            <div><h2>{worker.name}</h2><p className="small muted">{prettyDate(date)} · {t('wage_line', { amt: rupees(wage) })}</p></div>
          </div>
          <button className="icon-btn" style={{ marginLeft: 'auto' }} aria-label={t('edit_worker')} onClick={() => setPerson(person ? null : { name: worker.name, wage: String(wageOn(worker)), from: todayKey(), fixAll: false })}>
            <Pencil size={16} />
          </button>
          <button className="icon-btn" onClick={onClose} aria-label={t('close')}><X size={18} /></button>
        </div>

        {person && (
          <div className="rate-edit">
            <div className="input-row">
              <label style={{ flex: 1.6, display: 'grid', gap: 4 }}>
                <span className="small muted">{t('name')}</span>
                <input className="text-input" value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} />
              </label>
              <label style={{ flex: 1, display: 'grid', gap: 4 }}>
                <span className="small muted">{t('wage_rs')}</span>
                <input className="text-input" inputMode="numeric" value={person.wage} onChange={(e) => setPerson({ ...person, wage: e.target.value.replace(/[^\d]/g, '') })} />
              </label>
            </div>
            {Number(person.wage) > 0 && Number(person.wage) !== wageOn(worker) && (
              <div style={{ display: 'grid', gap: 8 }}>
                {!person.fixAll && (
                  <label style={{ display: 'grid', gap: 4 }}>
                    <span className="small muted">{t('wage_from')}</span>
                    <input className="text-input" type="date" value={person.from} onChange={(e) => e.target.value && setPerson({ ...person, from: e.target.value })} />
                  </label>
                )}
                <label className="check">
                  <input type="checkbox" checked={person.fixAll} onChange={(e) => setPerson({ ...person, fixAll: e.target.checked })} />
                  <span className="small">{t('wage_fix_all')}</span>
                </label>
                <p className="small muted">
                  {person.fixAll ? t('wage_fix_note') : t('wage_from_note', { date: shortDate(person.from), old: rupees(wageOn(worker, addDays(person.from, -1))) })}
                </p>
              </div>
            )}
            <div className="row spread">
              <button className="btn btn-ghost danger" onClick={() => { if (window.confirm(t('remove_confirm', { name: worker.name }))) onRemoveWorker(worker.id); }}>
                <Trash2 size={16} /> {t('remove_worker')}
              </button>
              <button className="btn btn-soft" disabled={!person.name.trim() || !Number(person.wage)}
                onClick={() => {
                  const changed = Number(person.wage) !== wageOn(worker);
                  onEditWorker(worker.id, person.name.trim(), changed ? Number(person.wage) : null, person.fixAll ? null : person.from);
                  setPerson(null);
                }}>
                {t('save')}
              </button>
            </div>
          </div>
        )}

        <span className="label">{t('attendance')}</span>
        <div className="segmented">
          {['present', 'half', 'absent'].map((key) => (
            <button key={key} className={st === key ? `on ${key}` : ''} onClick={() => pick(key)}>{t(LABEL[key])}</button>
          ))}
        </div>

        <span className="label">{t('overtime')}</span>
        <div className={`stepper ${canOt ? '' : 'off'}`}>
          <button onClick={() => step(-1)} disabled={!canOt || h <= 0} aria-label={t('ot_less')}><Minus size={20} /></button>
          <div>
            <b>{hoursText(h)}</b>
            <span className="small muted">
              {!canOt ? t('ot_full_only') : h > 0 ? `${h} × ${rupees(rate)} = ${rupees(h * rate)}` : t('ot_add')}
            </span>
          </div>
          <button onClick={() => step(1)} disabled={!canOt} aria-label={t('ot_more')}><Plus size={20} /></button>
        </div>

        {!editRate ? (
          <div className="rate-row">
            <span><b>{t('per_hour', { amt: rupees(rate) })}</b> <span className="muted">· {sourceText}</span></span>
            <button className="btn-ghost btn" onClick={() => { setRateText(String(rate)); setEditRate(true); }}>{t('change')}</button>
          </div>
        ) : (
          <div className="rate-edit">
            <label className="small muted" htmlFor="ot-rate">{t('ot_rate_label')}</label>
            <input id="ot-rate" className="text-input" inputMode="numeric" value={rateText} autoFocus
              onChange={(e) => setRateText(e.target.value.replace(/[^\d]/g, ''))} />
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-soft" style={{ flex: 1 }} disabled={!Number(rateText)} onClick={() => saveRate('worker')}>{t('only_x', { name: worker.name })}</button>
              <button className="btn btn-soft" style={{ flex: 1 }} disabled={!Number(rateText)} onClick={() => saveRate('site')}>{t('whole_site')}</button>
            </div>
            <div className="row spread">
              <button className="btn btn-ghost" onClick={() => { onSetRate(source === 'site' ? 'site' : 'worker', worker.id, null); setEditRate(false); }} disabled={source === 'auto'}>
                {t('back_auto', { amt: rupees(autoOtRate(worker, date)) })}
              </button>
              <button className="btn btn-ghost" onClick={() => setEditRate(false)}>{t('cancel')}</button>
            </div>
          </div>
        )}

        <span className="label">{t('advance')}</span>
        {advances.length > 0 && (
          <div className="given">
            {advances.map((a) => (
              <div className="given-row" key={a.id}>
                <Wallet size={16} />
                <span>{t('adv_given', { amt: rupees(a.amount) })}</span>
                <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => onRemoveAdvance(a.id)} aria-label={t('adv_remove', { amt: rupees(a.amount) })}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <label className="amount">
          <span>₹</span>
          <input
            inputMode="numeric"
            placeholder={advances.length ? t('adv_more') : t('adv_amount')}
            value={advance}
            onChange={(e) => setAdvance(e.target.value.replace(/[^\d]/g, '').slice(0, 7))}
            aria-label={t('adv_label')}
          />
        </label>

        <button className="btn btn-primary btn-block" onClick={() => onSave(st, canOt ? h : 0, Number(advance) || 0)}>
          {Number(advance) ? t('save_adv', { amt: rupees(Number(advance)) }) : t('save')}
        </button>
      </div>
    </div>
  );
}
