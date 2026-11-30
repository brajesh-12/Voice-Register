import { useEffect, useRef, useState } from 'react';
import { getStatus } from './lib/api.js';
import { useStore } from './lib/store.js';
import { sampleProject, emptyProject } from './lib/sample.js';
import { examples, GROUPS, groupLabel } from './lib/examples.js';
import { LANGUAGES, setLanguage, t } from './lib/i18n.js';
import { setAiVoice } from './lib/speech.js';
import { EmptyHome, LanguagePicker, TypePicker, Setup, Tutorial } from './screens/Onboarding.jsx';
import Register from './screens/Register.jsx';
import Hisaab from './screens/Hisaab.jsx';
import VoiceSheet from './components/VoiceSheet.jsx';
import { ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, IndianRupee, Languages, Mic, Sparkles, UserPlus, X } from 'lucide-react';
import WorkerAdder from './components/WorkerAdder.jsx';
import MonthPicker from './components/MonthPicker.jsx';
import { addDays, addMonths, monthKey, monthLabel, prettyDate, todayKey } from './lib/dates.js';

export default function App() {
  const store = useStore();
  const { state, active } = store;
  const [flow, setFlow] = useState(null); // null | 'lang' | 'type' | 'setup'
  const [tab, setTab] = useState('register');
  const [voice, setVoice] = useState(null); // null | { text }
  const [help, setHelp] = useState(false);
  const [filter, setFilter] = useState({ period: 'week', workerId: null });
  const [status, setStatus] = useState({ ai: false });
  const [date, setDate] = useState(todayKey());
  const [month, setMonth] = useState(monthKey()); // hisaab month
  const [adding, setAdding] = useState(false);
  // "Saved · Undo" after any change made by voice or in a sheet
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const notify = (text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  };
  const withUndo = (fn, text) => (...args) => { fn(...args); notify(text?.(...args) || t('toast_saved')); };
  const [pickMonth, setPickMonth] = useState(false);
  useEffect(() => { getStatus().then((s) => { setStatus(s); setAiVoice(s.tts); }); }, []);
  // every t() call below reads this; changing it re-renders the whole app
  setLanguage(state.lang);
  // Hinglish is written in English letters, so only Hindi is marked as Hindi
  useEffect(() => { document.documentElement.lang = state.lang === 'hi' ? 'hi' : 'en'; }, [state.lang]);
  // A tab left open overnight: when the person comes back, move "today" forward
  const today = useRef(todayKey());
  useEffect(() => {
    const check = () => {
      const now = todayKey();
      if (now === today.current) return;
      setDate((d) => (d === today.current ? now : d));
      today.current = now;
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => { document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); };
  }, []);

  const startNew = () => setFlow('type');

  /* onboarding: language first (also reachable later from the help sheet) */
  if (!state.lang || flow === 'lang')
    return (
      <div className="phone">
        <LanguagePicker
          value={state.lang}
          onBack={state.lang ? () => setFlow(null) : null}
          onPick={(lang) => { store.setLang(lang); setFlow(null); }}
        />
      </div>
    );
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
            aria-label={t('choose_register')}
            value={active.id}
            onChange={(e) => (e.target.value === 'new' ? startNew() : store.setActive(e.target.value))}
          >
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option value="new">{t('new_register')}</option>
          </select>
          {/* what you see: the name with the chevron right after it; the select above is invisible */}
          <span className="site-name">{active.name}</span>
          <ChevronDown size={18} />
        </label>
        <div className="row" style={{ gap: 8 }}>
          <span className={`badge ${status.ai ? 'ai' : ''}`} title={status.ai ? `Speech: ${status.stt || 'browser'} · AI: ${status.llm || 'rules'}` : t('no_key')}>
            {status.ai && <Sparkles size={12} />}{status.ai ? t('ai_mode') : t('basic_mode')}
          </span>
          <button className="round-btn plain" onClick={() => setHelp(true)} aria-label={t('help')}><CircleHelp size={24} /></button>
        </div>
        </div>
        {tab === 'register' ? (
          <div className="date-bar">
            <button className="round-btn" onClick={() => setDate(addDays(date, -1))} aria-label={t('prev_day')}><ChevronLeft size={20} /></button>
            <div style={{ textAlign: 'center' }}>
              <b>{date === todayKey() ? t('today_attendance') : t('attendance')}</b>
              <span>{prettyDate(date)}</span>
            </div>
            <button className="round-btn" disabled={date >= todayKey()} onClick={() => setDate(addDays(date, 1))} aria-label={t('next_day')}><ChevronRight size={20} /></button>
          </div>
        ) : (
          <div className="date-bar">
            <button className="round-btn" aria-label={t('prev_month')}
              onClick={() => { setMonth(addMonths(month, filter.period === 'month' ? -1 : 0)); setFilter({ ...filter, period: 'month' }); }}>
              <ChevronLeft size={20} />
            </button>
            <button className="month-title" onClick={() => setPickMonth(true)} aria-label={t('pick_month')}>
              <b>{t('hisaab')}</b>
              <span>{filter.period === 'month' ? monthLabel(month) : filter.period === 'week' ? t('this_week') : t('all_time')}<ChevronDown size={14} /></span>
            </button>
            <button className="round-btn" aria-label={t('next_month')} disabled={filter.period === 'month' && month >= monthKey()}
              onClick={() => { setMonth(filter.period === 'month' ? addMonths(month, 1) : monthKey()); setFilter({ ...filter, period: 'month' }); }}>
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </header>

      <main className="screen">
        {tab === 'register' ? (
          <Register
            project={active} date={date} onSetStatus={store.setStatus} onSetOtRate={store.setOtRate}
            onSetDay={withUndo(store.setDay)}
            onRemoveAdvance={withUndo(store.removeAdvance)}
            onEditWorker={withUndo(store.updateWorker)}
            onRemoveWorker={withUndo(store.removeWorker, (id) => t('toast_removed', { name: active.workers.find((w) => w.id === id)?.name }))}
          />
        ) : (
          <Hisaab project={active} filter={filter} setFilter={setFilter} month={month} />
        )}
      </main>

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button onClick={() => { store.undo(); setToast(null); }}>{t('undo')}</button>
        </div>
      )}
      {tab === 'register' && (
        <button className="fab" onClick={() => setAdding(true)}><UserPlus size={20} /> {t('add')}</button>
      )}

      <nav className="bottom">
        <button className={`tab ${tab === 'register' ? 'on' : ''}`} onClick={() => setTab('register')}><ClipboardList size={22} /> {t('tab_register')}</button>
        <button className="mic" onClick={() => setVoice({ text: '' })} aria-label={t('speak')}><Mic size={28} /></button>
        <button className={`tab ${tab === 'hisaab' ? 'on' : ''}`} onClick={() => setTab('hisaab')}><IndianRupee size={22} /> {t('hisaab')}</button>
      </nav>

      {voice && (
        <VoiceSheet
          key={voice.text}
          project={active}
          status={status}
          initialText={voice.text}
          onApply={withUndo(store.applyOps)}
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
            <div className="row spread"><h2>{t('add_labour')}</h2><button className="icon-btn" onClick={() => setAdding(false)} aria-label={t('close')}><X size={18} /></button></div>
            <WorkerAdder
              existing={active.workers}
              status={status}
              onAdd={(list) => store.applyOps(list.map((w) => ({ type: 'add_worker', name: w.name, wage: w.wage })))}
            />
            <button className="btn btn-primary btn-block" onClick={() => setAdding(false)}>{t('done')}</button>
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
            <div className="row spread"><h2>{t('help_title')}</h2><button className="icon-btn" onClick={() => setHelp(false)} aria-label={t('close')}><X size={18} /></button></div>
            <button className="lang-row" onClick={() => { setHelp(false); setFlow('lang'); }}>
              <Languages size={18} /> {t('language')}: <b>{LANGUAGES.find((l) => l.id === state.lang)?.name}</b>
              <ChevronRight size={18} style={{ marginLeft: 'auto' }} />
            </button>
            {GROUPS.map((g) => (
              <div key={g}>
                <p className="label" style={{ marginBottom: 8 }}>{groupLabel(g)}</p>
                <div className="examples">
                  {examples().filter((e) => e.group === g).map((e) => (
                    <button key={e.text} className="example" onClick={() => { setHelp(false); setVoice({ text: e.text }); }}>{e.text}</button>
                  ))}
                </div>
              </div>
            ))}
            <button className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={() => { if (window.confirm(t('reset_confirm'))) { store.reset(); setHelp(false); } }}>{t('reset_data')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
