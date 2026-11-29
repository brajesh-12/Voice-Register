import { useEffect, useState } from 'react';
import { getStatus } from './lib/api.js';
import { useStore } from './lib/store.js';
import { sampleProject, emptyProject } from './lib/sample.js';
import { EXAMPLES } from './lib/examples.js';
import { EmptyHome, TypePicker, Setup, Tutorial } from './screens/Onboarding.jsx';
import Register from './screens/Register.jsx';
import Hisaab from './screens/Hisaab.jsx';
import VoiceSheet from './components/VoiceSheet.jsx';
import { ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, IndianRupee, Mic, Sparkles, UserPlus, X } from 'lucide-react';
import WorkerAdder from './components/WorkerAdder.jsx';
import MonthPicker from './components/MonthPicker.jsx';
import { addDays, addMonths, monthKey, monthLabel, prettyDate, todayKey } from './lib/dates.js';

export default function App() {
  const store = useStore();
  const { state, active } = store;
  const [flow, setFlow] = useState(null); // null | 'type' | 'setup'
  const [tab, setTab] = useState('register');
  const [voice, setVoice] = useState(null); // null | { text }
  const [help, setHelp] = useState(false);
  const [filter, setFilter] = useState({ period: 'week', workerId: null });
  const [status, setStatus] = useState({ ai: false });
  const [date, setDate] = useState(todayKey());
  const [month, setMonth] = useState(monthKey()); // hisaab month
  const [adding, setAdding] = useState(false);
  const [pickMonth, setPickMonth] = useState(false);
  useEffect(() => { getStatus().then(setStatus); }, []);

  const startNew = () => setFlow('type');

  /* onboarding */
  if (flow === 'type') return <div className="phone"><TypePicker onPick={() => setFlow('setup')} onBack={() => setFlow(null)} /></div>;
  if (flow === 'setup')
    return (
      <div className="phone">
        <Setup
          status={status}
          onBack={() => setFlow('type')}
          onDone={(name, workers) => { store.addProject(emptyProject(name, workers)); setFlow(null); setTab('register'); }}
        />
      </div>
    );
  if (!active)
    return (
      <div className="phone">
        <EmptyHome onCreate={startNew} onSample={() => store.addProject(sampleProject())} />
      </div>
    );

  return (
    <div className="phone">
      <header className="appbar">
        <div className="appbar-row">
        <label className="site-switch">
          <span className="site-avatar">{active.name[0]}</span>
          <select
            aria-label="Register chuniye"
            value={active.id}
            onChange={(e) => (e.target.value === 'new' ? startNew() : store.setActive(e.target.value))}
          >
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option value="new">+ Naya register</option>
          </select>
          <ChevronDown size={18} />
        </label>
        <div className="row" style={{ gap: 8 }}>
          <span className={`badge ${status.ai ? 'ai' : ''}`} title={status.ai ? `Speech: ${status.stt || 'browser'} · AI: ${status.llm || 'rules'}` : 'Bina API key ke chal raha hai'}>
            {status.ai && <Sparkles size={12} />}{status.ai ? 'AI mode' : 'Basic mode'}
          </span>
          <button className="round-btn" onClick={() => setHelp(true)} aria-label="Madad"><CircleHelp size={20} /></button>
        </div>
        </div>
        {tab === 'register' ? (
          <div className="date-bar">
            <button className="round-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Pichla din"><ChevronLeft size={20} /></button>
            <div style={{ textAlign: 'center' }}>
              <b>{date === todayKey() ? 'Aaj Ki Haazri' : 'Haazri'}</b>
              <span>{prettyDate(date)}</span>
            </div>
            <button className="round-btn" disabled={date >= todayKey()} onClick={() => setDate(addDays(date, 1))} aria-label="Agla din"><ChevronRight size={20} /></button>
          </div>
        ) : (
          <div className="date-bar">
            <button className="round-btn" aria-label="Pichla mahina"
              onClick={() => { setMonth(addMonths(month, filter.period === 'month' ? -1 : 0)); setFilter({ ...filter, period: 'month' }); }}>
              <ChevronLeft size={20} />
            </button>
            <button className="month-title" onClick={() => setPickMonth(true)} aria-label="Mahina chuniye">
              <b>Hisaab</b>
              <span>{filter.period === 'month' ? monthLabel(month) : filter.period === 'week' ? 'Is hafte' : 'Shuru se ab tak'}<ChevronDown size={14} /></span>
            </button>
            <button className="round-btn" aria-label="Agla mahina" disabled={filter.period === 'month' && month >= monthKey()}
              onClick={() => { setMonth(filter.period === 'month' ? addMonths(month, 1) : monthKey()); setFilter({ ...filter, period: 'month' }); }}>
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </header>

      <main className="screen">
        {tab === 'register' ? (
          <Register project={active} date={date} onSetStatus={store.setStatus} onSetDay={store.setDay} />
        ) : (
          <Hisaab project={active} filter={filter} setFilter={setFilter} month={month} />
        )}
      </main>

      {tab === 'register' && (
        <button className="fab" onClick={() => setAdding(true)}><UserPlus size={20} /> Add</button>
      )}

      <nav className="bottom">
        <button className={`tab ${tab === 'register' ? 'on' : ''}`} onClick={() => setTab('register')}><ClipboardList size={22} /> Register</button>
        <button className="mic" onClick={() => setVoice({ text: '' })} aria-label="Boliye"><Mic size={28} /></button>
        <button className={`tab ${tab === 'hisaab' ? 'on' : ''}`} onClick={() => setTab('hisaab')}><IndianRupee size={22} /> Hisaab</button>
      </nav>

      {voice && (
        <VoiceSheet
          key={voice.text}
          project={active}
          status={status}
          initialText={voice.text}
          onApply={store.applyOps}
          onOpenHisaab={(f) => {
            // the hisaab screen shows this week, a month, or one person's all-time account
            if (f.period === 'month') setMonth(monthKey());
            else if (f.period === 'last_month') { setMonth(addMonths(monthKey(), -1)); f = { ...f, period: 'month' }; }
            else if (f.period === 'last_week') f = { ...f, period: 'week' };
            setFilter(f);
            setTab('hisaab');
          }}
          onClose={() => setVoice(null)}
        />
      )}

      {pickMonth && (
        <MonthPicker
          value={filter.period === 'month' ? month : monthKey()}
          onPick={(mk) => { setMonth(mk); setFilter({ ...filter, period: 'month' }); }}
          onClose={() => setPickMonth(false)}
        />
      )}

      {adding && (
        <div className="overlay" onClick={() => setAdding(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grabber" />
            <div className="row spread"><h2>Naya labour jodo</h2><button className="icon-btn" onClick={() => setAdding(false)} aria-label="Band karo"><X size={18} /></button></div>
            <WorkerAdder
              existing={active.workers}
              status={status}
              onAdd={(list) => store.applyOps(list.map((w) => ({ type: 'add_worker', name: w.name, wage: w.wage })))}
            />
            <button className="btn btn-primary btn-block" onClick={() => setAdding(false)}>Ho gaya</button>
          </div>
        </div>
      )}

      {!state.tutorialDone && !voice && (
        <Tutorial onSkip={store.finishTutorial} onTry={(text) => { store.finishTutorial(); setVoice({ text }); }} />
      )}

      {help && (
        <div className="overlay" onClick={() => setHelp(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grabber" />
            <div className="row spread"><h2>Aise boliye</h2><button className="icon-btn" onClick={() => setHelp(false)} aria-label="Band karo"><X size={18} /></button></div>
            {['Haazri', 'Paisa', 'Sawaal', 'Naya labour'].map((g) => (
              <div key={g}>
                <p className="label" style={{ marginBottom: 8 }}>{g}</p>
                <div className="examples">
                  {EXAMPLES.filter((e) => e.group === g).map((e) => (
                    <button key={e.text} className="example" onClick={() => { setHelp(false); setVoice({ text: e.text }); }}>{e.text}</button>
                  ))}
                </div>
              </div>
            ))}
            <button className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={() => { if (window.confirm('Saara data mita dein?')) { store.reset(); setHelp(false); } }}>Sab data reset karo</button>
          </div>
        </div>
      )}
    </div>
  );
}
