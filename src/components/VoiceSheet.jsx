import { useEffect, useRef, useState } from 'react';
import { listen, record, recordingSupported, speak, speechSupported, inSpokenLanguage, stopSpeaking } from '../lib/speech.js';
import { transcribeAudio, understandText } from '../lib/api.js';
import { hisaabRows, otRate, rupees, shareText, whatsappLink } from '../lib/hisaab.js';
import { answer } from '../lib/answers.js';
import { periodRange, PERIOD_LABEL, prettyDate, shortDate } from '../lib/dates.js';
import { examples } from '../lib/examples.js';
import { hours, t as tr } from '../lib/i18n.js';
import { CircleCheck, CircleX, Clock3, HandCoins, IndianRupee, Keyboard, MessageCircle, Mic, SendHorizontal, Sparkles, Square, Timer, TriangleAlert, UserPlus, Wallet, X } from 'lucide-react';

// The core voice flow, as a short conversation: what you said → what the app understood
// (confirm card) or its answer. The mic at the bottom asks a follow-up.
export default function VoiceSheet({ project, status, initialText = '', onApply, onOpenHisaab, onClose }) {
  const [text, setText] = useState(initialText);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [turns, setTurns] = useState([]); // [{ id, said, result }]
  const [thinking, setThinking] = useState(false);
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);
  const result = turns.at(-1)?.result || null; // the latest reply is the one you can act on
  const useAiMic = Boolean(status?.stt) && recordingSupported;
  const stopRef = useRef(null);
  const savedRef = useRef(false); // set when the user saves, so closing does not cut off "saved"

  const name = (id) => project.workers.find((w) => w.id === id)?.name || '?';

  const understand = async (t) => {
    if (!t.trim()) return;
    stopSpeaking();
    setError('');
    setText('');
    const id = Date.now();
    setTurns((all) => [...all, { id, said: t.trim(), result: null }]);
    setThinking(true);
    const r = await understandText(t, project, status);
    setThinking(false);
    setTurns((all) => all.map((x) => (x.id === id ? { ...x, result: r } : x)));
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
    // closed: drop half-recorded audio and stop talking — except the "saved" message, which should finish
    return () => { stopRef.current?.(true); if (!savedRef.current) stopSpeaking(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep the newest message in view
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [turns, thinking, listening]);

  const startListening = () => {
    stopSpeaking();
    setError('');
    setText('');
    setTyping(false);
    setListening(true);
    if (useAiMic) {
      // AI mode: record audio → Sarvam speech-to-text on the server
      record({
        onDone: async (blob) => {
          setListening(false);
          setThinking(true);
          try {
            const t = await transcribeAudio(blob, project);
            setThinking(false);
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
      onFinal: (t) => { setListening(false); if (t) understand(t); },
      onError: (msg) => { setListening(false); setError(msg); },
    });
  };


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
    savedRef.current = true;
    onApply(result.ops);
    const money = result.ops.filter((o) => o.type === 'advance' || o.type === 'payment');
    speak(inSpokenLanguage(() => (money.length ? tr('saved_money') : tr('saved'))));
    onClose();
  };

  const title = listening ? tr('vs_listening') : thinking ? tr('vs_thinking') : turns.length ? tr('vs_conversation') : tr('vs_speak');
  const canSpeak = useAiMic || speechSupported;
  const showTyping = typing || !canSpeak;
  const latestId = turns.at(-1)?.id;

  // One reply: confirm card, answer, AI answer, or "didn't understand"
  const reply = (r, latest) => {
    if (!r) return null;
    if (r.kind === 'ops') {
      const date = r.ops?.[0]?.date;
      return (
        <div className={`card ${latest ? '' : 'stale'}`}>
          <p className="small muted" style={{ marginBottom: 4 }}>
            {date ? `${prettyDate(date)} · ` : ''}{latest ? tr('vs_check') : tr('vs_not_saved')}{r.source === 'ai' ? ' · AI' : ''}
          </p>
          {r.ops.flatMap(opLine).map(([Icon, tone, line], i) => (
            <div className="op" key={i}><span className={`op-icon ${tone}`}><Icon size={18} /></span><span>{line}</span></div>
          ))}
          {r.ambiguous.map((a) => (
            <p key={a.heard} className="warn"><TriangleAlert size={16} /> {tr('vs_ambiguous', { heard: a.heard, options: a.options.map(name).join(tr('vs_or')) })}</p>
          ))}
          {(r.unknownNames || []).map((n) => (
            <p key={n} className="warn"><TriangleAlert size={16} /> {tr('vs_unknown_name', { name: n })}</p>
          ))}
          {latest && (
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-soft" onClick={startListening} disabled={!canSpeak}>{tr('change')}</button>
              <button className="btn btn-primary btn-block" disabled={!r.ops.length} onClick={confirm}>{tr('vs_confirm')}</button>
            </div>
          )}
        </div>
      );
    }
    if (r.kind === 'query') {
      const q = r.query;
      const a = answer(q, project);
      const period = q.period || 'week';
      return (
        <div className="card" style={{ display: 'grid', gap: 10 }}>
          <p className="answer-text">{a.text}</p>
          {a.items && <ul className="answer-list">{a.items.map((item) => <li key={item}>{item}</li>)}</ul>}
          {latest && a.share && (
            <a className="btn btn-primary btn-block" target="_blank" rel="noreferrer"
              href={whatsappLink(shareText(project, hisaabRows(project, { ...periodRange(period), workerId: q.workerId }), PERIOD_LABEL[period]))}>
              <MessageCircle size={18} /> {tr('whatsapp')}
            </a>
          )}
          {latest && (a.share || q.period) && (
            <button className="btn btn-soft btn-block" onClick={() => { onOpenHisaab({ workerId: q.workerId, period }); onClose(); }}>
              {tr('vs_full')}
            </button>
          )}
        </div>
      );
    }
    if (r.kind === 'open') {
      return (
        <div className="card" style={{ display: 'grid', gap: 8 }}>
          <p className="answer-text">{r.text}</p>
          <p className="small muted row" style={{ gap: 6 }}><Sparkles size={14} /> {tr('vs_ai_answer')}</p>
        </div>
      );
    }
    return <p className="warn"><TriangleAlert size={16} /> {tr('vs_not_understood')}</p>;
  };

  const exampleChips = (
    <div className="examples">
      {examples().filter((ex, i) => [0, 3, 4, 6, 8].includes(i)).map((ex) => (
        <button key={ex.text} className="example" onClick={() => understand(ex.text)}>{ex.text}</button>
      ))}
    </div>
  );

  const typeBox = (
    <form className="input-row" onSubmit={(e) => { e.preventDefault(); understand(text); }}>
      <input className="text-input" autoFocus={typing} placeholder={tr('vs_type_ph')} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-primary send-btn" type="submit" disabled={!text.trim() || thinking} aria-label={tr('vs_send')}>
        <SendHorizontal size={18} />
      </button>
    </form>
  );

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet chat-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grabber" />
        <div className="row spread">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={tr('close')}><X size={18} /></button>
        </div>

        <div className="chat">
          {turns.map((turn) => (
            <div key={turn.id} className="turn">
              <p className="bubble">{turn.said}</p>
              {reply(turn.result, turn.id === latestId)}
            </div>
          ))}

          {/* while listening: your words appear as you speak */}
          {listening && (
            <p className="bubble live">{text || (useAiMic ? tr('vs_speak_dots') : tr('vs_speak_dots'))}</p>
          )}
          {thinking && <div className="row" style={{ justifyContent: 'center', padding: 8 }}><span className="spinner" /></div>}
          {error && <p className="warn"><TriangleAlert size={16} /> {error}</p>}
          {result?.kind === 'unknown' && !listening && !thinking && exampleChips}

          {/* first open: big mic + what you can say */}
          {!turns.length && !listening && !thinking && (
            <div style={{ display: 'grid', gap: 8 }}>
              <span className="label">{tr('vs_you_can_say')}</span>
              {exampleChips}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* bottom: mic for the next question (or the type box) */}
        <div className="chat-footer">
          {showTyping ? (
            <>
              {typeBox}
              {canSpeak && <button className="link-btn" onClick={startListening}><Mic size={15} /> {tr('vs_speak_instead')}</button>}
              {!canSpeak && <p className="hint">{tr('vs_no_mic')}</p>}
            </>
          ) : (
            <>
              <button
                className={`mic ${turns.length ? 'mic-sm' : ''} ${listening ? 'listening listening-ring' : ''}`}
                onClick={listening ? () => stopRef.current?.() : startListening}
                disabled={thinking}
                aria-label={listening ? tr('vs_stop') : tr('vs_start')}
              >
                {listening ? <Square size={22} fill="currentColor" /> : <Mic size={turns.length ? 24 : 28} />}
              </button>
              <span className="small muted">
                {listening ? tr('vs_done_tap') : turns.length ? tr('vs_follow_up') : tr('vs_tap_speak')}
              </span>
              {!listening && <button className="link-btn" onClick={() => setTyping(true)}><Keyboard size={15} /> {tr('vs_type_instead')}</button>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
