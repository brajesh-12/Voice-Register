import { useEffect, useRef, useState } from 'react';
import { listen, record, recordingSupported, speak, speechSupported } from '../lib/speech.js';
import { transcribeAudio, understandText } from '../lib/api.js';
import { hisaabRows, otRate, rupees, shareText, whatsappLink } from '../lib/hisaab.js';
import { answer } from '../lib/answers.js';
import { periodRange, PERIOD_LABEL, prettyDate } from '../lib/dates.js';
import { EXAMPLES } from '../lib/examples.js';
import { CircleCheck, CircleX, Clock3, HandCoins, MessageCircle, Mic, Square, Timer, TriangleAlert, UserPlus, Wallet, X } from 'lucide-react';

// The core voice flow: listen → understand → confirm (or answer).
export default function VoiceSheet({ project, status, initialText = '', onApply, onOpenHisaab, onClose }) {
  const [text, setText] = useState(initialText);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [thinking, setThinking] = useState(false);
  const useAiMic = Boolean(status?.stt) && recordingSupported;
  const stopRef = useRef(null);

  const name = (id) => project.workers.find((w) => w.id === id)?.name || '?';

  const understand = async (t) => {
    if (!t.trim()) return;
    setThinking(true);
    const r = await understandText(t, project, status);
    setThinking(false);
    setResult(r);
    if (r.kind === 'query') speak(answer(r.query, project).text);
  };

  useEffect(() => {
    if (initialText) understand(initialText);
    return () => stopRef.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startListening = () => {
    setError('');
    setResult(null);
    setText('');
    setListening(true);
    if (useAiMic) {
      // AI mode: record audio → Sarvam speech-to-text on the server
      record({
        onDone: async (blob) => {
          setListening(false);
          setThinking(true);
          try {
            const t = await transcribeAudio(blob, project);
            setText(t);
            if (t) await understand(t); else setError('Awaaz sunai nahi di, dobara try karein.');
          } catch {
            setError('AI se jawab nahi aaya. Type karke try karein.');
          } finally {
            setThinking(false);
          }
        },
        onError: (msg) => { setListening(false); setError(msg); },
      }).then((stop) => { stopRef.current = stop; });
      return;
    }
    stopRef.current = listen({
      onPartial: setText,
      onFinal: (t) => { setListening(false); if (t) { setText(t); understand(t); } },
      onError: (msg) => { setListening(false); setError(msg); },
    });
  };

  // Answers are calculated in lib/answers.js (plain code, no AI math).
  const answerFor = (query) => answer(query, project);

  // Each line of the confirm card: [Icon, tone, text]
  function opLine(op) {
    if (op.type === 'all_except') {
      const present = project.workers.length - op.absent.length - op.half.length;
      return [
        [CircleCheck, 'green', `${present} log poore din present`],
        ...op.absent.map((id) => [CircleX, 'red', `${name(id)} nahi aaya`]),
        ...op.half.map((id) => [Clock3, 'amber', `${name(id)} aadha din`]),
      ];
    }
    if (op.type === 'set') {
      const map = { present: [CircleCheck, 'green', 'present'], absent: [CircleX, 'red', 'nahi aaya'], half: [Clock3, 'amber', 'aadha din'] };
      const [Icon, tone, label] = map[op.status];
      return [[Icon, tone, `${name(op.workerId)} ${label}`]];
    }
    if (op.type === 'advance') return [[Wallet, 'accent', `${name(op.workerId)} ko ${rupees(op.amount)} advance`]];
    if (op.type === 'payment') return [[HandCoins, 'accent', `${name(op.workerId)} ko ${rupees(op.amount)} diye`]];
    if (op.type === 'add_worker') return [[UserPlus, 'accent', `Naya labour: ${op.name}, ${rupees(op.wage)} roz`]];
    if (op.type === 'overtime') {
      const w = project.workers.find((x) => x.id === op.workerId);
      return [[Timer, 'accent', `${name(op.workerId)}: ${op.hours} ${op.hours === 1 ? 'ghanta' : 'ghante'} overtime (${rupees(op.hours * otRate(w))})`]];
    }
    return [];
  }

  const confirm = () => {
    onApply(result.ops);
    const money = result.ops.filter((o) => o.type === 'advance' || o.type === 'payment');
    speak(money.length ? 'Save ho gaya. Paisa bhi likh diya.' : 'Haazri save ho gayi.');
    onClose();
  };

  const q = result?.kind === 'query' ? result.query : null;
  const date = result?.ops?.[0]?.date;
  const title = listening ? 'Sun raha hoon…' : thinking ? 'Samajh raha hoon…' : result?.kind === 'query' ? 'Jawab' : result?.kind === 'ops' ? 'Yeh samjha' : 'Boliye';

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="row spread">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Band karo"><X size={18} /></button>
        </div>

        {listening && (
          <div className="transcript">
            {text || <span className="muted">{useAiMic ? 'Boliye, phir mic dobara dabaiye…' : 'Boliye…'}</span>}
          </div>
        )}

        {!listening && (
          <div className="input-row">
            <input
              className="text-input"
              placeholder="Boliye ya yahan type karein"
              value={text}
              onChange={(e) => { setText(e.target.value); setResult(null); }}
              onKeyDown={(e) => e.key === 'Enter' && understand(text)}
            />
            <button className="btn btn-soft" style={{ minHeight: 48 }} onClick={() => understand(text)} disabled={!text.trim() || thinking}>Samjho</button>
          </div>
        )}

        {thinking && <div className="row" style={{ justifyContent: 'center', padding: 12 }}><span className="spinner" /></div>}

        {!result && !thinking && (
          <div style={{ display: 'grid', justifyItems: 'center', gap: 8, padding: '4px 0' }}>
            <button
              className={`mic ${listening ? 'listening listening-ring' : ''}`}
              onClick={listening ? () => stopRef.current?.() : startListening}
              aria-label={listening ? 'Rok do' : 'Bolna shuru karein'}
            >
              {listening ? <Square size={24} fill="currentColor" /> : <Mic size={28} />}
            </button>
            <span className="small muted">{listening ? 'Ho gaya? Dabaiye' : 'Dabaiye aur boliye'}</span>
          </div>
        )}
        {!speechSupported && !useAiMic && !result && <p className="hint">Is browser mein mic nahi chalega. Chrome mein kholiye ya type kariye.</p>}
        {error && <p className="warn"><TriangleAlert size={16} /> {error}</p>}

        {result?.kind === 'ops' && (
          <div className="card">
            <p className="small muted" style={{ marginBottom: 4 }}>
              {date ? prettyDate(date) : ''} · save karne se pehle check karein{result.source === 'ai' ? ' · AI' : ''}
            </p>
            {result.ops.flatMap(opLine).map(([Icon, tone, line], i) => (
              <div className="op" key={i}><span className={`op-icon ${tone}`}><Icon size={18} /></span><span>{line}</span></div>
            ))}
            {result.ambiguous.map((a) => (
              <p key={a.heard} className="warn"><TriangleAlert size={16} /> "{a.heard}": {a.options.map(name).join(' ya ')}? Naam saaf boliye.</p>
            ))}
            {(result.unknownNames || []).map((n) => (
              <p key={n} className="warn"><TriangleAlert size={16} /> "{n}" register mein nahi hai. Naya labour hai to boliye: "Naya labour {n} 600 roz"</p>
            ))}
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-soft" onClick={() => setResult(null)}>Badlo</button>
              <button className="btn btn-primary btn-block" disabled={!result.ops.length} onClick={confirm}>Sahi hai, save karo</button>
            </div>
          </div>
        )}

        {q && (() => {
          const a = answerFor(q);
          const period = q.period || 'week';
          return (
            <div className="card" style={{ display: 'grid', gap: 10 }}>
              <p style={{ fontSize: 18, fontWeight: 650, lineHeight: 1.45 }}>{a.text}</p>
              {a.items && (
                <ul className="answer-list">
                  {a.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
              {a.share && (
                <a
                  className="btn btn-primary btn-block"
                  href={whatsappLink(shareText(project, hisaabRows(project, { ...periodRange(period), workerId: q.workerId }), PERIOD_LABEL[period]))}
                  target="_blank" rel="noreferrer"
                >
                  <MessageCircle size={18} /> WhatsApp pe bhejo
                </a>
              )}
              {(a.share || q.period) && (
                <button className="btn btn-soft btn-block" onClick={() => { onOpenHisaab({ workerId: q.workerId, period }); onClose(); }}>
                  Poora hisaab dekho
                </button>
              )}
            </div>
          );
        })()}

        {result?.kind === 'unknown' && (
          <p className="warn"><TriangleAlert size={16} /> Samajh nahi aaya. Aise boliye:</p>
        )}

        {(!result || result.kind === 'unknown') && !listening && !thinking && (
          <div style={{ display: 'grid', gap: 8 }}>
            {!result && <span className="label">Aise bol sakte hain</span>}
            <div className="examples">
              {EXAMPLES.slice(0, 5).map((ex) => (
                <button key={ex.text} className="example" onClick={() => { setText(ex.text); understand(ex.text); }}>
                  {ex.text}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
