import { useState } from 'react';
import { RegisterIllustration, MicIcon } from '../components/Art.jsx';
import { parseWorkerList } from '../lib/rules.js';
import { listen, speechSupported } from '../lib/speech.js';
import { rupees } from '../lib/hisaab.js';
import { TUTORIAL } from '../lib/examples.js';

/* ---------- 1. Empty home ---------- */
export function EmptyHome({ onCreate, onSample }) {
  return (
    <div className="screen center">
      <RegisterIllustration />
      <h1>Register ab bolkar bharein</h1>
      <p className="muted">Haazri, advance aur hisaab — bina likhe, bina type kiye. Bas boliye.</p>
      <button className="btn btn-primary btn-block" onClick={onCreate}>+ Naya register banao</button>
      <button className="btn btn-ghost" onClick={onSample}>Sample register dekho</button>
    </div>
  );
}

/* ---------- 2. Register type ---------- */
const TYPES = [
  { id: 'labour', emoji: '👷', title: 'Labour haazri', desc: 'Haazri, dihadi, advance, hisaab' },
  { id: 'stock', emoji: '🛒', title: 'Dukaan ka stock', desc: 'Maal aaya, maal gaya', soon: true },
  { id: 'fees', emoji: '📚', title: 'Tuition fees', desc: 'Kisne fees di, kiski baaki', soon: true },
  { id: 'orders', emoji: '📦', title: 'Orders', desc: 'WhatsApp orders, delivery', soon: true },
];

export function TypePicker({ onPick, onBack }) {
  return (
    <div className="screen">
      <button className="btn-ghost btn" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={onBack}>← Wapas</button>
      <h1>Kaunsa register banana hai?</h1>
      <div className="types">
        {TYPES.map((t) => (
          <button key={t.id} className={`type ${t.soon ? 'soon' : ''}`} onClick={() => !t.soon && onPick(t.id)} disabled={t.soon}>
            <span className="emoji">{t.emoji}</span>
            <b>{t.title}</b>
            <span className="small muted">{t.soon ? 'Jald aa raha hai' : t.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 3. Setup: site name + workers by voice ---------- */
export function Setup({ onDone, onBack }) {
  const [site, setSite] = useState('');
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const workers = parseWorkerList(text);

  const speakWorkers = () => {
    setListening(true);
    listen({
      onPartial: setText,
      onFinal: (t) => { setListening(false); if (t) setText(t); },
      onError: () => setListening(false),
    });
  };

  return (
    <div className="screen">
      <button className="btn-ghost btn" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={onBack}>← Wapas</button>
      <h1>Labour haazri register</h1>

      <label className="card">
        <p className="small muted">Site / project ka naam</p>
        <input className="text-input" style={{ width: '100%', marginTop: 8 }} placeholder="jaise: Sector 21 site" value={site} onChange={(e) => setSite(e.target.value)} />
      </label>

      <div className="card">
        <p className="small muted">Labour ke naam aur roz ki dihadi boliye</p>
        <p className="say" style={{ margin: '10px 0' }}>"Ramesh 700, Suresh 650, Mohan aur Pappu 600 roz"</p>
        <div className="row">
          <input className="text-input" placeholder="Ya type karein" value={text} onChange={(e) => setText(e.target.value)} />
          {speechSupported && (
            <button className={`mic ${listening ? 'pulse' : ''}`} style={{ marginTop: 0, width: 52, height: 52, border: 0 }} onClick={speakWorkers} aria-label="Naam boliye">
              <MicIcon />
            </button>
          )}
        </div>
      </div>

      {workers.length > 0 && (
        <div className="list">
          {workers.map((w) => (
            <div className="worker" key={w.name}>
              <span className="avatar">{w.name[0]}</span>
              <span className="name"><b>{w.name}</b></span>
              <span className="muted">{rupees(w.wage)} / din</span>
            </div>
          ))}
        </div>
      )}

      <button className="btn btn-primary btn-block" disabled={!site.trim() || !workers.length} onClick={() => onDone(site.trim(), workers)}>
        Register banao ({workers.length} log)
      </button>
    </div>
  );
}

/* ---------- 4. Tutorial ---------- */
export function Tutorial({ onTry, onSkip }) {
  const [step, setStep] = useState(0);
  const card = TUTORIAL[step];
  const last = step === TUTORIAL.length - 1;
  return (
    <div className="overlay">
      <div className="sheet">
        <div className="dots">{TUTORIAL.map((_, i) => <span key={i} className={`dot ${i === step ? 'on' : ''}`} />)}</div>
        <h2>{card.title}</h2>
        <p className="muted">{card.body}</p>
        <p className="small muted">Aise boliye:</p>
        <p className="say">"{card.say}"</p>
        <button className="btn btn-soft btn-block" onClick={() => onTry(card.say)}>▶ Try karke dekho</button>
        <div className="row spread">
          <button className="btn btn-ghost" onClick={onSkip}>Skip</button>
          <button className="btn btn-primary" onClick={() => (last ? onSkip() : setStep(step + 1))}>{last ? 'Shuru karein' : 'Aage'}</button>
        </div>
      </div>
    </div>
  );
}
