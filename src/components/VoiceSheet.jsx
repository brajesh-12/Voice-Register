import { useEffect, useRef, useState } from 'react';
import { listen, record, recordingSupported, speak, speechSupported } from '../lib/speech.js';
import { transcribeAudio, understandText } from '../lib/api.js';
import { hisaabRows, rupees, summaryForDay, shareText, whatsappLink } from '../lib/hisaab.js';
import { periodRange, PERIOD_LABEL, prettyDate } from '../lib/dates.js';
import { EXAMPLES } from '../lib/examples.js';
import { MicIcon } from './Art.jsx';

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
    if (r.kind === 'query') speak(answerText(r.query));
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

  /* ---------- answers for questions (math done in hisaab.js) ---------- */
  function answerText(q) {
    if (q.type === 'count') {
      const s = summaryForDay(project, q.date);
      return `${prettyDate(q.date)}: ${s.present} poore din, ${s.half} aadha din, ${s.absent} nahi aaye.`;
    }
    if (!q.workerId) return 'Kiska? Naam ke saath poochiye.';
    const [row] = hisaabRows(project, { ...periodRange(q.period), workerId: q.workerId });
    if (q.type === 'advance') return `${row.worker.name} ka ${PERIOD_LABEL[q.period].toLowerCase()} advance ${rupees(row.advance)} hai.`;
    return `${row.worker.name}: ${row.days} din × ${rupees(row.worker.wage)} = ${rupees(row.earned)}` +
      (row.advance ? `, advance ${rupees(row.advance)}` : '') +
      (row.paid ? `, diye ${rupees(row.paid)}` : '') +
      `. Baaki ${rupees(row.due)}.`;
  }

  function opLine(op) {
    if (op.type === 'all_except') {
      const present = project.workers.length - op.absent.length - op.half.length;
      return [
        ['✅', `${present} log poore din present`],
        ...op.absent.map((id) => ['❌', `${name(id)} nahi aaya`]),
        ...op.half.map((id) => ['🌓', `${name(id)} aadha din`]),
      ];
    }
    if (op.type === 'set') {
      const label = { present: 'present', absent: 'nahi aaya', half: 'aadha din' }[op.status];
      return [[{ present: '✅', absent: '❌', half: '🌓' }[op.status], `${name(op.workerId)} ${label}`]];
    }
    if (op.type === 'advance') return [['💰', `${name(op.workerId)} ko ${rupees(op.amount)} advance`]];
    if (op.type === 'payment') return [['🤝', `${name(op.workerId)} ko ${rupees(op.amount)} diye`]];
    if (op.type === 'add_worker') return [['➕', `Naya labour: ${op.name}, ${rupees(op.wage)} roz`]];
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

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row spread">
          <h2>{listening ? 'Sun raha hoon…' : thinking ? 'Samajh raha hoon…' : result ? 'Yeh samjha' : 'Boliye'}</h2>
          <button className="btn-ghost btn" onClick={onClose}>Band</button>
        </div>

        {listening && <div className="transcript">{text || <span className="muted">{useAiMic ? 'Boliye, phir mic dobara dabaiye…' : 'Boliye…'}</span>}</div>}

        <div className="row">
          <input
            className="text-input"
            placeholder="Ya yahan type karein"
            value={text}
            onChange={(e) => { setText(e.target.value); setResult(null); }}
            onKeyDown={(e) => e.key === 'Enter' && understand(text)}
          />
          <button className="btn btn-soft" onClick={() => understand(text)}>Samjho</button>
        </div>

        {!result && !thinking && (
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className={`mic ${listening ? 'pulse' : ''}`} style={{ marginTop: 0 }} onClick={listening ? () => stopRef.current?.() : startListening} aria-label="Bolna shuru karein">
              <MicIcon />
            </button>
          </div>
        )}
        {!speechSupported && !useAiMic && !result && <p className="hint">Is browser mein mic nahi chalega. Chrome mein kholiye ya type kariye.</p>}
        {error && <p className="hint" style={{ color: 'var(--red)' }}>{error}</p>}

        {result?.kind === 'ops' && (
          <div className="card">
            <p className="small muted">{date ? prettyDate(date) : ''} · save karne se pehle check karein · {result.source === 'ai' ? 'AI' : 'Basic'}</p>
            {result.ops.flatMap(opLine).map(([icon, line], i) => (
              <div className="op" key={i}><span className="op-icon">{icon}</span><span>{line}</span></div>
            ))}
            {result.ambiguous.map((a) => (
              <p key={a.heard} className="small" style={{ color: 'var(--amber)' }}>
                "{a.heard}" — {a.options.map(name).join(' ya ')}? Naam saaf boliye.
              </p>
            ))}
            {(result.unknownNames || []).map((n) => (
              <p key={n} className="small" style={{ color: 'var(--amber)' }}>"{n}" register mein nahi hai. Naya labour hai to boliye: "Naya labour {n} 600 roz"</p>
            ))}
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn btn-soft" onClick={() => setResult(null)}>Badlo</button>
              <button className="btn btn-primary btn-block" disabled={!result.ops.length} onClick={confirm}>Sahi hai, save karo</button>
            </div>
          </div>
        )}

        {q && (
          <div className="card">
            <p style={{ fontSize: 18, fontWeight: 600 }}>{answerText(q)}</p>
            {q.type === 'hisaab' && q.workerId && (
              <a
                className="btn btn-primary btn-block"
                style={{ display: 'block', marginTop: 12, textDecoration: 'none' }}
                href={whatsappLink(shareText(project, hisaabRows(project, { ...periodRange(q.period), workerId: q.workerId }), PERIOD_LABEL[q.period]))}
                target="_blank" rel="noreferrer"
              >
                WhatsApp pe bhejo
              </a>
            )}
            <button className="btn btn-soft btn-block" style={{ marginTop: 8 }} onClick={() => { onOpenHisaab({ workerId: q.workerId, period: q.period || 'week' }); onClose(); }}>
              Poora hisaab dekho
            </button>
          </div>
        )}

        {result?.kind === 'unknown' && (
          <div className="card">
            <p><b>Samajh nahi aaya.</b> Aise boliye:</p>
          </div>
        )}

        {(!result || result.kind === 'unknown') && !listening && !thinking && (
          <div className="examples">
            {EXAMPLES.slice(0, 5).map((ex) => (
              <button key={ex.text} className="example" onClick={() => { setText(ex.text); understand(ex.text); }}>
                {ex.text}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
