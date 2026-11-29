import { useState } from 'react';
import { ArrowLeft, BookOpen, HardHat, IndianRupee, Mic, MessageCircle, Package, Play, ShoppingCart, Sparkles, X } from 'lucide-react';
import MicButton from '../components/MicButton.jsx';
import WorkerAdder from '../components/WorkerAdder.jsx';
import { Avatar, RegisterIllustration } from '../components/Art.jsx';
import { rupees } from '../lib/hisaab.js';
import { TUTORIAL } from '../lib/examples.js';

/* ---------- 1. Empty home ---------- */
export function EmptyHome({ onCreate, onSample }) {
  return (
    <div className="screen center" style={{ gap: 20 }}>
      <RegisterIllustration />
      <div style={{ display: 'grid', gap: 8 }}>
        <h1>Register ab bolkar bharein</h1>
        <p className="muted">Haazri, advance aur hisaab — bina likhe, bina type kiye. Bas boliye.</p>
      </div>
      <div style={{ display: 'grid', gap: 6, width: '100%' }}>
        <button className="btn btn-primary btn-block" onClick={onCreate}>Naya register banao</button>
        <button className="btn btn-ghost" onClick={onSample}>Sample register dekho</button>
      </div>
    </div>
  );
}

/* ---------- 2. Register type ---------- */
const TYPES = [
  { id: 'labour', Icon: HardHat, title: 'Labour haazri', desc: 'Haazri, dihadi, advance, hisaab' },
  { id: 'stock', Icon: ShoppingCart, title: 'Dukaan ka stock', desc: 'Maal aaya, maal gaya', soon: true },
  { id: 'fees', Icon: BookOpen, title: 'Tuition fees', desc: 'Kisne di, kiski baaki', soon: true },
  { id: 'orders', Icon: Package, title: 'Orders', desc: 'WhatsApp orders, delivery', soon: true },
];

export function TypePicker({ onPick, onBack }) {
  return (
    <div className="screen">
      <button className="back" onClick={onBack}><ArrowLeft size={18} /> Wapas</button>
      <div style={{ display: 'grid', gap: 6 }}>
        <h1>Kaunsa register banana hai?</h1>
        <p className="muted">Abhi labour haazri taiyaar hai. Baaki jald aa rahe hain.</p>
      </div>
      <div className="types">
        {TYPES.map(({ id, Icon, title, desc, soon }) => (
          <button key={id} className={`type ${soon ? 'soon' : ''}`} onClick={() => !soon && onPick(id)} disabled={soon}>
            <span className="type-icon"><Icon size={22} /></span>
            <b>{title}</b>
            <span className="small muted">{desc}</span>
            {soon && <span className="pill">Jald aa raha hai</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 3. Setup: site name + workers (type one by one, or speak a list) ---------- */
const titleCase = (t) => t.trim().replace(/\s+/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase());

export function Setup({ status, onDone, onBack }) {
  const [site, setSite] = useState('');
  const [workers, setWorkers] = useState([]);

  return (
    <div className="screen">
      <button className="back" onClick={onBack}><ArrowLeft size={18} /> Wapas</button>
      <h1>Labour haazri register</h1>

      <div style={{ display: 'grid', gap: 8 }}>
        <span className="label">Site ka naam</span>
        <div className="input-row">
          <input className="text-input" placeholder="jaise: Sector 21 site" value={site} onChange={(e) => setSite(e.target.value)} />
          <MicButton status={status} label="Site ka naam boliye" onPartial={setSite} onText={(t) => setSite(titleCase(t))} />
        </div>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <span className="label">Labour aur roz ki dihadi</span>
        <WorkerAdder existing={workers} status={status} onAdd={(list) => setWorkers((cur) => [...cur, ...list])} />
      </div>

      {workers.length > 0 && (
        <div className="list">
          {workers.map((w) => (
            <div className="worker" key={w.name}>
              <Avatar name={w.name} />
              <span className="name"><b>{w.name}</b><span>{rupees(w.wage)} / din</span></span>
              <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label={`${w.name} hatao`}
                onClick={() => setWorkers(workers.filter((x) => x.name !== w.name))}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <button className="btn btn-primary btn-block sticky-cta" style={{ marginTop: 'auto' }} disabled={!site.trim() || !workers.length} onClick={() => onDone(site.trim(), workers)}>
        Register banao{workers.length ? ` · ${workers.length} log` : ''}
      </button>
    </div>
  );
}

/* ---------- 4. Tutorial ---------- */
const STEP_ICONS = [Mic, IndianRupee, MessageCircle];

export function Tutorial({ onTry, onSkip }) {
  const [step, setStep] = useState(0);
  const card = TUTORIAL[step];
  const last = step === TUTORIAL.length - 1;
  const Icon = STEP_ICONS[step];
  return (
    <div className="overlay">
      <div className="sheet" style={{ gap: 16 }}>
        <div className="grabber" />
        <div className="row spread">
          <span className="step-icon"><Icon size={26} /></span>
          <div className="dots">{TUTORIAL.map((_, i) => <span key={i} className={`dot ${i === step ? 'on' : ''}`} />)}</div>
        </div>
        <div style={{ display: 'grid', gap: 6 }}>
          <h2>{card.title}</h2>
          <p className="muted">{card.body}</p>
        </div>
        <p className="say">"{card.say}"</p>
        <button className="btn btn-soft btn-block" onClick={() => onTry(card.say)}><Play size={16} /> Try karke dekho</button>
        <div className="row spread">
          <button className="btn btn-ghost" onClick={onSkip}>Skip</button>
          <button className="btn btn-primary" onClick={() => (last ? onSkip() : setStep(step + 1))}>
            {last ? <><Sparkles size={16} /> Shuru karein</> : 'Aage'}
          </button>
        </div>
      </div>
    </div>
  );
}
