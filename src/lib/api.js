// Talks to the Express server. Every call falls back gracefully: if the
// server or the AI is unavailable, the app keeps working in Basic mode.
import { parse } from './rules.js';
import { todayKey } from './dates.js';
import { getLanguage } from './i18n.js';

export async function getStatus() {
  try {
    const res = await fetch('/api/status');
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    return { ai: false, stt: null, llm: null };
  }
}

export async function transcribeAudio(blob, project) {
  const names = project.workers.map((w) => w.name);
  const res = await fetch('/api/transcribe', {
    method: 'POST',
    headers: {
      'Content-Type': blob.type || 'audio/webm',
      'x-worker-names': encodeURIComponent(JSON.stringify(names)),
      'x-lang': getLanguage(),
    },
    body: blob,
  });
  if (!res.ok) throw new Error('transcribe_failed');
  return (await res.json()).text || '';
}

// AI first (when available), rules as the safety net.
export async function understandText(text, project, status) {
  if (status?.llm) {
    try {
      const res = await fetch('/api/understand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          today: todayKey(),
          workers: project.workers.map(({ id, name, aliases, wage }) => ({ id, name, aliases, wage })),
        }),
      });
      if (res.ok) {
        const result = await res.json();
        if (result.kind !== 'unknown') return result;
      }
    } catch { /* fall through to rules */ }
  }
  return { ...parse(text, project), source: 'rules' };
}
