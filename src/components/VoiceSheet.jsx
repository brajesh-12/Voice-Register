import { useEffect, useRef, useState } from 'react';
import { listen, record, recordingSupported, speak, speechSupported, inSpokenLanguage, stopSpeaking } from '../lib/speech.js';
import { transcribeAudio, understandText } from '../lib/api.js';
import { hisaabRows, otRate, rupees, shareText, whatsappLink } from '../lib/hisaab.js';
import { answer } from '../lib/answers.js';
import { periodRange, PERIOD_LABEL, prettyDate, shortDate } from '../lib/dates.js';
import { examples } from '../lib/examples.js';
import { hours, t as tr } from '../lib/i18n.js';
import { CircleCheck, CircleX, Clock3, HandCoins, IndianRupee, MessageCircle, Mic, Sparkles, Square, Timer, TriangleAlert, UserPlus, Wallet, X } from 'lucide-react';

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
    if (r.kind === 'query') speak(inSpokenLanguage(() => answer(r.query, project).text));
    if (r.kind === 'open') speak(r.spoken || r.text);
    // Money is read back before saving, so a mis-heard amount is caught by ear
    if (r.kind === 'ops') {
      const money = r.ops.filter((o) => o.type === 'advance' || o.type === 'payment');
      if (money.length) speak(inSpokenLanguage(() => `${money.flatMap(opLine).map((l) => l[2]).join('. ')}. ${tr('is_it_right')}`));
    }
  };

  useEffect(() => {
    if (initialText) understand(initialText);
    return () => { stopRef.current?.(true); stopSpeaking(); }; // closed: drop half-recorded audio, stop talking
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
            if (t) await understand(t); else setError(tr('vs_no_voice'));
          } catch {
            setError(tr('vs_ai_failed'));
          } finally {
            setThinking(false);
          }
        },
        onSilent: () => { setListening(false); setError(tr('vs_no_voice')); },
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
        [CircleCheck, 'green', tr('op_present_n', { n: present })],
        ...op.absent.map((id) => [CircleX, 'red', tr('op_absent', { name: name(id) })]),
        ...op.half.map((id) => [Clock3, 'amber', tr('op_half', { name: name(id) })]),
      ];
    }
    if (op.type === 'set') {
      const map = { present: [CircleCheck, 'green', 'op_present'], absent: [CircleX, 'red', 'op_absent'], half: [Clock3, 'amber', 'op_half'] };
      const [Icon, tone, key] = map[op.status];
      return [[Icon, tone, tr(key, { name: name(op.workerId) })]];
    }
    if (op.type === 'advance') return [[Wallet, 'accent', tr('op_advance', { name: name(op.workerId), amt: rupees(op.amount) })]];
    if (op.type === 'payment') return [[HandCoins, 'accent', tr('op_payment', { name: name(op.workerId), amt: rupees(op.amount) })]];
    if (op.type === 'add_worker') return [[UserPlus, 'accent', tr('op_add_worker', { name: op.name, amt: rupees(op.wage) })]];
    if (op.type === 'wage_change') return [[IndianRupee, 'accent', tr('op_wage_change', { name: name(op.workerId), amt: rupees(op.wage), date: op.from ? shortDate(op.from) : '—' })]];
    if (op.type === 'overtime') {
      const w = project.workers.find((x) => x.id === op.workerId);
      return [[Timer, 'accent', tr('op_overtime', { name: name(op.workerId), h: hours(op.hours), amt: rupees(op.hours * otRate(w, project, op.date)) })]];
    }
    return [];
  }

  const confirm = () => {
    onApply(result.ops);
    const money = result.ops.filter((o) => o.type === 'advance' || o.type === 'payment');
    speak(inSpokenLanguage(() => (money.length ? tr('saved_money') : tr('saved'))));
    onClose();
  };

  const q = result?.kind === 'query' ? result.query : null;
  const date = result?.ops?.[0]?.date;
  const title = listening ? tr('vs_listening') : thinking ? tr('vs_thinking') : ['query', 'open'].includes(result?.kind) ? tr('vs_answer') : result?.kind === 'ops' ? tr('vs_understood') : tr('vs_speak');

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="row spread">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={tr('close')}><X size={18} /></button>
        </div>

        {listening && (
          <div className="transcript">
            {text || <span className="muted">{useAiMic ? tr('vs_speak_then_tap') : tr('vs_speak_dots')}</span>}
          </div>
        )}

        {!listening && (
          <div className="input-row">
            <input
              className="text-input"
              placeholder={tr('vs_type_ph')}
              value={text}
              onChange={(e) => { setText(e.target.value); setResult(null); }}
              onKeyDown={(e) => e.key === 'Enter' && understand(text)}
            />
            <button className="btn btn-soft" style={{ minHeight: 48 }} onClick={() => understand(text)} disabled={!text.trim() || thinking}>{tr('vs_understand')}</button>
          </div>
        )}

        {thinking && <div className="row" style={{ justifyContent: 'center', padding: 12 }}><span className="spinner" /></div>}

        {!result && !thinking && (
          <div style={{ display: 'grid', justifyItems: 'center', gap: 8, padding: '4px 0' }}>
            <button
              className={`mic ${listening ? 'listening listening-ring' : ''}`}
              onClick={listening ? () => stopRef.current?.() : startListening}
              aria-label={listening ? tr('vs_stop') : tr('vs_start')}
            >
              {listening ? <Square size={24} fill="currentColor" /> : <Mic size={28} />}
            </button>
            <span className="small muted">{listening ? tr('vs_done_tap') : tr('vs_tap_speak')}</span>
          </div>
        )}
        {!speechSupported && !useAiMic && !result && <p className="hint">{tr('vs_no_mic')}</p>}
        {error && <p className="warn"><TriangleAlert size={16} /> {error}</p>}

        {result?.kind === 'ops' && (
          <div className="card">
            <p className="small muted" style={{ marginBottom: 4 }}>
              {date ? `${prettyDate(date)} · ` : ''}{tr('vs_check')}{result.source === 'ai' ? ' · AI' : ''}
            </p>
            {result.ops.flatMap(opLine).map(([Icon, tone, line], i) => (
              <div className="op" key={i}><span className={`op-icon ${tone}`}><Icon size={18} /></span><span>{line}</span></div>
            ))}
            {result.ambiguous.map((a) => (
              <p key={a.heard} className="warn"><TriangleAlert size={16} /> {tr('vs_ambiguous', { heard: a.heard, options: a.options.map(name).join(tr('vs_or')) })}</p>
            ))}
            {(result.unknownNames || []).map((n) => (
              <p key={n} className="warn"><TriangleAlert size={16} /> {tr('vs_unknown_name', { name: n })}</p>
            ))}
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-soft" onClick={() => setResult(null)}>{tr('change')}</button>
              <button className="btn btn-primary btn-block" disabled={!result.ops.length} onClick={confirm}>{tr('vs_confirm')}</button>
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
                  <MessageCircle size={18} /> {tr('whatsapp')}
                </a>
              )}
              {(a.share || q.period) && (
                <button className="btn btn-soft btn-block" onClick={() => { onOpenHisaab({ workerId: q.workerId, period }); onClose(); }}>
                  {tr('vs_full')}
                </button>
              )}
            </div>
          );
        })()}

        {result?.kind === 'open' && (
          <div className="card" style={{ display: 'grid', gap: 8 }}>
            <p style={{ fontSize: 18, fontWeight: 650, lineHeight: 1.45 }}>{result.text}</p>
            <p className="small muted row" style={{ gap: 6 }}><Sparkles size={14} /> {tr('vs_ai_answer')}</p>
          </div>
        )}

        {result?.kind === 'unknown' && (
          <p className="warn"><TriangleAlert size={16} /> {tr('vs_not_understood')}</p>
        )}

        {(!result || result.kind === 'unknown') && !listening && !thinking && (
          <div style={{ display: 'grid', gap: 8 }}>
            {!result && <span className="label">{tr('vs_you_can_say')}</span>}
            <div className="examples">
              {examples().filter((ex, i) => [0, 3, 4, 6, 8].includes(i)).map((ex) => (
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
