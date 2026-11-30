import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { listen, record, recordingSupported, speechSupported } from '../lib/speech.js';
import { transcribeAudio } from '../lib/api.js';
import { t } from '../lib/i18n.js';

// A small mic button for form fields. Uses Sarvam (AI mode) when available,
// otherwise Chrome's built-in speech recognition.
export default function MicButton({ status, onText, onPartial, names = [], label, size = 48 }) {
  const [state, setState] = useState('idle'); // idle | listening | thinking
  const stopRef = useRef(null);
  const useAi = Boolean(status?.stt) && recordingSupported;
  // leaving the screen while listening: throw the recording away
  useEffect(() => () => stopRef.current?.(true), []);
  if (!useAi && !speechSupported) return null;

  const start = () => {
    if (state === 'listening') { stopRef.current?.(); return; }
    if (state === 'thinking') return;
    setState('listening');
    if (useAi) {
      record({
        onDone: async (blob) => {
          setState('thinking');
          try {
            const text = await transcribeAudio(blob, { workers: names.map((name) => ({ name })) });
            if (text) onText(text);
          } catch { /* keep what was typed */ }
          setState('idle');
        },
        onSilent: () => setState('idle'),
        onError: () => setState('idle'),
      }).then((stop) => { stopRef.current = stop; });
    } else {
      stopRef.current = listen({
        onPartial,
        onFinal: (text) => { setState('idle'); if (text) onText(text); },
        onError: () => setState('idle'),
      });
    }
  };

  return (
    <button
      type="button"
      className={`mic ${state === 'listening' ? 'listening listening-ring' : ''}`}
      style={{ width: size, height: size, boxShadow: 'none' }}
      onClick={start}
      aria-label={state === 'listening' ? t('vs_stop') : label || t('speak')}
    >
      {state === 'thinking' ? <span className="spinner" style={{ borderColor: 'rgba(255,255,255,0.4)', borderTopColor: '#fff' }} />
        : state === 'listening' ? <Square size={size * 0.38} fill="currentColor" />
        : <Mic size={size * 0.42} />}
    </button>
  );
}
