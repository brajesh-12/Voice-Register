import { useState } from 'react';
import { ArrowLeft, BookOpen, Check, HardHat, IndianRupee, Mic, MessageCircle, Package, Play, ShoppingCart, Sparkles, X } from 'lucide-react';
import MicButton from '../components/MicButton.jsx';
import WorkerAdder from '../components/WorkerAdder.jsx';
import { Avatar, RegisterIllustration } from '../components/Art.jsx';
import { rupees } from '../lib/hisaab.js';
import { tutorial } from '../lib/examples.js';
import { COMING_SOON, LANGUAGES, t } from '../lib/i18n.js';
import { numberWordsToDigits } from '../lib/numbers.js';

// Logo + name, shown on the first screens
function Brand() {
  return (
    <div className="brand">
      <img src="/logo.svg" alt="" width="40" height="40" />
      <span>Bol Khata</span>
    </div>
  );
}

/* ---------- 0. Language ---------- */
// First screen. Each option is written in its own language so anyone can find theirs.
export function LanguagePicker({ value, onPick, onBack }) {
  const [lang, setLang] = useState(value || 'hinglish');
  return (
    <div className="screen">
      {onBack && <button className="back" onClick={onBack}><ArrowLeft size={18} /> {t('back')}</button>}
      <Brand />
      <div style={{ display: 'grid', gap: 6 }}>
        <h1>Choose your language</h1>
        <p className="muted">अपनी भाषा चुनिए · Apni bhasha chuniye</p>
      </div>
      <div className="langs" role="radiogroup">
        {LANGUAGES.map((l) => (
          <button key={l.id} role="radio" aria-checked={lang === l.id} className={`lang ${lang === l.id ? 'on' : ''}`} onClick={() => setLang(l.id)}>
            <span><b>{l.name}</b><span className="small muted">{l.sample}</span></span>
            <span className="lang-check">{lang === l.id && <Check size={16} />}</span>
          </button>
        ))}
      </div>
      <p className="label">{value ? t('coming_soon') : 'Coming soon · जल्द आ रहा है'}</p>
      <div className="soon-langs">
        {COMING_SOON.map((n) => <span key={n} className="pill">{n}</span>)}
      </div>
      <button className="btn btn-primary btn-block sticky-cta" style={{ marginTop: 'auto' }} onClick={() => onPick(lang)}>
        {LANGUAGES.find((l) => l.id === lang).cta}
      </button>
    </div>
  );
}

/* ---------- 1. Empty home ---------- */
export function EmptyHome({ onCreate, onSample }) {
  return (
    <div className="screen center" style={{ gap: 20 }}>
      <Brand />
      <RegisterIllustration />
      <div style={{ display: 'grid', gap: 8 }}>
        <h1>{t('empty_title')}</h1>
        <p className="muted">{t('empty_sub')}</p>
      </div>
      <div style={{ display: 'grid', gap: 6, width: '100%' }}>
        <button className="btn btn-primary btn-block" onClick={onCreate}>{t('create_register')}</button>
        <button className="btn btn-ghost" onClick={onSample}>{t('see_sample')}</button>
      </div>
    </div>
  );
}

/* ---------- 2. Register type ---------- */
const TYPES = [
  { id: 'labour', Icon: HardHat },
  { id: 'stock', Icon: ShoppingCart, soon: true },
  { id: 'fees', Icon: BookOpen, soon: true },
  { id: 'orders', Icon: Package, soon: true },
];

export function TypePicker({ onPick, onBack }) {
  return (
    <div className="screen">
      <button className="back" onClick={onBack}><ArrowLeft size={18} /> {t('back')}</button>
      <div style={{ display: 'grid', gap: 6 }}>
        <h1>{t('type_title')}</h1>
        <p className="muted">{t('type_sub')}</p>
      </div>
      <div className="types">
        {TYPES.map(({ id, Icon, soon }) => (
          <button key={id} className={`type ${soon ? 'soon' : ''}`} onClick={() => !soon && onPick(id)} disabled={soon}>
            <span className="type-icon"><Icon size={22} /></span>
            <b>{t(`type_${id}`)}</b>
            <span className="small muted">{t(`type_${id}_d`)}</span>
            {soon && <span className="pill">{t('coming_soon')}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 3. Setup: site name + workers (type one by one, or speak a list) ---------- */
const titleCase = (s) => s.trim().replace(/\s+/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase());

export function Setup({ status, onDone, onBack }) {
  const [site, setSite] = useState('');
  const [workers, setWorkers] = useState([]);

  return (
    <div className="screen">
      <button className="back" onClick={onBack}><ArrowLeft size={18} /> {t('back')}</button>
      <h1>{t('setup_title')}</h1>

      <div style={{ display: 'grid', gap: 8 }}>
        <span className="label">{t('site_name')}</span>
        <div className="input-row">
          <input className="text-input" placeholder={t('site_placeholder')} value={site} onChange={(e) => setSite(e.target.value)} />
          <MicButton status={status} label={t('say_site')} onPartial={setSite} onText={(txt) => setSite(titleCase(numberWordsToDigits(txt)))} />
        </div>
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <span className="label">{t('labour_wage')}</span>
        <WorkerAdder existing={workers} status={status} onAdd={(list) => setWorkers((cur) => [...cur, ...list])} />
      </div>

      {workers.length > 0 && (
        <div className="list">
          {workers.map((w) => (
            <div className="worker" key={w.name}>
              <Avatar name={w.name} />
              <span className="name"><b>{w.name}</b><span>{t('per_day', { amt: rupees(w.wage) })}</span></span>
              <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label={t('remove_x', { name: w.name })}
                onClick={() => setWorkers(workers.filter((x) => x.name !== w.name))}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <button className="btn btn-primary btn-block sticky-cta" style={{ marginTop: 'auto' }} disabled={!site.trim() || !workers.length} onClick={() => onDone(site.trim(), workers)}>
        {t('create_btn')}{workers.length ? ` · ${t('people_n', { n: workers.length })}` : ''}
      </button>
    </div>
  );
}

/* ---------- 4. Tutorial ---------- */
const STEP_ICONS = [Mic, IndianRupee, MessageCircle];

export function Tutorial({ onTry, onSkip }) {
  const [step, setStep] = useState(0);
  const cards = tutorial();
  const card = cards[step];
  const last = step === cards.length - 1;
  const Icon = STEP_ICONS[step];
  return (
    <div className="overlay">
      <div className="sheet" style={{ gap: 16 }}>
        <div className="grabber" />
        <div className="row spread">
          <span className="step-icon"><Icon size={26} /></span>
          <div className="dots">{cards.map((_, i) => <span key={i} className={`dot ${i === step ? 'on' : ''}`} />)}</div>
        </div>
        <div style={{ display: 'grid', gap: 6 }}>
          <h2>{card.title}</h2>
          <p className="muted">{card.body}</p>
        </div>
        <p className="say">"{card.say}"</p>
        <button className="btn btn-soft btn-block" onClick={() => onTry(card.say)}><Play size={16} /> {t('try_it')}</button>
        <div className="row spread">
          <button className="btn btn-ghost" onClick={onSkip}>{t('skip')}</button>
          <button className="btn btn-primary" onClick={() => (last ? onSkip() : setStep(step + 1))}>
            {last ? <><Sparkles size={16} /> {t('start')}</> : t('next')}
          </button>
        </div>
      </div>
    </div>
  );
}
