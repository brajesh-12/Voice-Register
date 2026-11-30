// Express server: keeps API keys on the server, runs the AI voice layer,
// and serves the built React app in production.
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config, transcribe, synthesize } from './providers.js';
import { ask, understand } from './understand.js';

try { process.loadEnvFile?.(); } catch { /* no .env file: Basic mode */ }

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, '..', 'dist');

app.use(express.json({ limit: '200kb' }));

// Which mode is on — drives the badge and the voice path in the app.
app.get('/api/status', (_req, res) => {
  const c = config();
  res.json({
    ai: Boolean(c.stt || c.llm),
    stt: c.stt ? c.stt.provider : null,
    llm: c.llm ? c.llm.model : null,
    tts: c.tts ? c.tts.provider : null,
  });
});

// Audio → text. Body is the raw recording; worker names come as a header.
app.post('/api/transcribe', express.raw({ type: ['audio/*', 'video/webm', 'application/octet-stream'], limit: '10mb' }), async (req, res) => {
  try {
    const names = JSON.parse(decodeURIComponent(req.get('x-worker-names') || '%5B%5D'));
    const text = await transcribe(req.body, req.get('content-type') || 'audio/webm', names, req.get('x-lang') || 'hinglish');
    res.json({ text });
  } catch (e) {
    sendError(res, e);
  }
});

// Text → operations / question (validated against the worker list).
app.post('/api/understand', async (req, res) => {
  const { text, workers = [], today } = req.body || {};
  if (!text || typeof text !== 'string') return res.status(400).json({ error: 'text_required' });
  try {
    const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : new Date().toISOString().slice(0, 10);
    res.json(await understand(text.slice(0, 1000), workers.slice(0, 300), todayKey));
  } catch (e) {
    sendError(res, e);
  }
});

// Spoken reply in a natural Indian voice (AI mode only; the browser voice is the fallback)
app.post('/api/speak', async (req, res) => {
  const { text, lang } = req.body || {};
  if (!text || typeof text !== 'string') return res.status(400).json({ error: 'text_required' });
  try {
    const audio = await synthesize(text, lang);
    res.set('Content-Type', 'audio/wav').send(audio);
  } catch (e) {
    console.error('[TTS]', e.message);
    sendError(res, e);
  }
});

// Open question → short answer read from the app's own calculated tables.
app.post('/api/ask', async (req, res) => {
  const { question, facts, lang } = req.body || {};
  if (!question || typeof question !== 'string' || typeof facts !== 'string') return res.status(400).json({ error: 'question_required' });
  try {
    res.json(await ask(question.slice(0, 500), facts.slice(0, 40000), ['en', 'hinglish', 'hi'].includes(lang) ? lang : 'hinglish'));
  } catch (e) {
    sendError(res, e);
  }
});

function sendError(res, e) {
  if (e.message === 'key_not_set') return res.status(400).json({ error: 'key_not_set', message: 'API key not set — using Basic mode.' });
  console.error(e.message);
  res.status(e.status || 500).json({ error: 'ai_failed', message: 'AI se jawab nahi aaya, Basic mode use ho raha hai.' });
}

// Production: serve the built app.
app.use(express.static(dist));
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  const c = config();
  console.log(`Voice Register running on http://localhost:${port}`);
  console.log(c.stt || c.llm ? `AI mode: STT=${c.stt?.provider || 'browser'}, LLM=${c.llm?.model || 'rules'}` : 'Basic mode (no API key set)');
});
