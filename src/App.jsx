import { useEffect, useState } from 'react';
import { getStatus } from './lib/api.js';
import { useStore } from './lib/store.js';
import { sampleProject, emptyProject } from './lib/sample.js';
import { EXAMPLES } from './lib/examples.js';
import { EmptyHome, TypePicker, Setup, Tutorial } from './screens/Onboarding.jsx';
import Register from './screens/Register.jsx';
import Hisaab from './screens/Hisaab.jsx';
import VoiceSheet from './components/VoiceSheet.jsx';
import { MicIcon } from './components/Art.jsx';

export default function App() {
  const store = useStore();
  const { state, active } = store;
  const [flow, setFlow] = useState(null); // null | 'type' | 'setup'
  const [tab, setTab] = useState('register');
  const [voice, setVoice] = useState(null); // null | { text }
  const [help, setHelp] = useState(false);
  const [filter, setFilter] = useState({ period: 'week', workerId: null });
  const [status, setStatus] = useState({ ai: false });
  useEffect(() => { getStatus().then(setStatus); }, []);

  const startNew = () => setFlow('type');

  /* onboarding */
  if (flow === 'type') return <div className="phone"><TypePicker onPick={() => setFlow('setup')} onBack={() => setFlow(null)} /></div>;
  if (flow === 'setup')
    return (
      <div className="phone">
        <Setup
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
      <div className="screen">
        <div className="topbar">
          <select
            className="project-select"
            value={active.id}
            onChange={(e) => (e.target.value === 'new' ? startNew() : store.setActive(e.target.value))}
          >
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            <option value="new">+ Naya register</option>
          </select>
          <div className="row" style={{ gap: 6 }}>
            <span className="badge" title={status.ai ? `Speech: ${status.stt || 'browser'} · AI: ${status.llm || 'rules'}` : 'Bina API key ke chal raha hai'}>{status.ai ? 'AI mode' : 'Basic mode'}</span>
            <button className="icon-btn" onClick={() => setHelp(true)} aria-label="Madad">?</button>
          </div>
        </div>

        {tab === 'register' ? (
          <Register project={active} onSetStatus={store.setStatus} />
        ) : (
          <Hisaab project={active} filter={filter} setFilter={setFilter} />
        )}
      </div>

      <nav className="bottom">
        <button className={`tab ${tab === 'register' ? 'on' : ''}`} onClick={() => setTab('register')}>📋 Register</button>
        <button className="mic" onClick={() => setVoice({ text: '' })} aria-label="Boliye"><MicIcon /></button>
        <button className={`tab ${tab === 'hisaab' ? 'on' : ''}`} onClick={() => setTab('hisaab')}>₹ Hisaab</button>
      </nav>

      {voice && (
        <VoiceSheet
          key={voice.text}
          project={active}
          status={status}
          initialText={voice.text}
          onApply={store.applyOps}
          onOpenHisaab={(f) => { setFilter(f); setTab('hisaab'); }}
          onClose={() => setVoice(null)}
        />
      )}

      {!state.tutorialDone && !voice && (
        <Tutorial onSkip={store.finishTutorial} onTry={(text) => { store.finishTutorial(); setVoice({ text }); }} />
      )}

      {help && (
        <div className="overlay" onClick={() => setHelp(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="row spread"><h2>Aise boliye</h2><button className="btn btn-ghost" onClick={() => setHelp(false)}>Band</button></div>
            {['Haazri', 'Paisa', 'Sawaal', 'Naya labour'].map((g) => (
              <div key={g}>
                <p className="small muted" style={{ marginBottom: 6 }}>{g}</p>
                <div className="examples">
                  {EXAMPLES.filter((e) => e.group === g).map((e) => (
                    <button key={e.text} className="example" onClick={() => { setHelp(false); setVoice({ text: e.text }); }}>{e.text}</button>
                  ))}
                </div>
              </div>
            ))}
            <button className="btn btn-ghost" onClick={() => { if (confirm('Saara data mita dein?')) store.reset(); }}>Sab data reset karo</button>
          </div>
        </div>
      )}
    </div>
  );
}
