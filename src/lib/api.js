// Talks to the Express server. Every call falls back gracefully: if the
// server or the AI is unavailable, the app keeps working in Basic mode.
import { parse } from './rules.js';
import { todayKey } from './dates.js';
import { getLanguage } from './i18n.js';
import { buildFacts } from './facts.js';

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
        if (result.kind === 'open') return await askOpen(text, project);
        if (result.kind !== 'unknown') return result;
      }
    } catch { /* fall through to rules */ }
  }
  return { ...parse(text, project), source: 'rules' };
}

// A question that none of our fixed answers cover: send the question plus the
// tables our code has calculated, and let the AI find the answer in them.
async function askOpen(question, project) {
  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, facts: buildFacts(project), lang: getLanguage() }),
  });
  if (!res.ok) throw new Error('ask_failed');
  return await res.json();
}
