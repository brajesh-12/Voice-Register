// Voice + AI providers. Everything is chosen from environment variables, so a
// provider can be swapped (or removed) without touching the app.
//
//   SARVAM_API_KEY  → Sarvam speech-to-text, and the default LLM
//   LLM_BASE_URL    → any OpenAI-compatible chat endpoint (default: Sarvam)
//   LLM_API_KEY     → key for that endpoint (default: SARVAM_API_KEY)
//   LLM_MODEL       → model name (default: sarvam-105b)

const env = (k, d = '') => (process.env[k] || d).trim();

export function config() {
  const sarvamKey = env('SARVAM_API_KEY');
  const llmKey = env('LLM_API_KEY', sarvamKey);
  return {
    stt: sarvamKey ? { provider: 'sarvam', key: sarvamKey } : null,
    tts: sarvamKey ? { provider: 'sarvam', key: sarvamKey, speaker: env('TTS_SPEAKER', 'ritu') } : null,
    llm: llmKey
      ? {
          baseUrl: env('LLM_BASE_URL', 'https://api.sarvam.ai/v1').replace(/\/$/, ''),
          key: llmKey,
          model: env('LLM_MODEL', 'sarvam-105b'),
        }
      : null,
  };
}

/* ---------- text to speech (Sarvam Bulbul) ---------- */
// Returns WAV audio. Hindi and Hinglish replies arrive in Devanagari, which Bulbul reads naturally.
export async function synthesize(text, lang) {
  const { tts } = config();
  if (!tts) throw Object.assign(new Error('tts_not_configured'), { status: 503 });
  const res = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: { 'api-subscription-key': tts.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text.slice(0, 500),
      language_code: lang === 'en' ? 'en-IN' : 'hi-IN',
      model: 'bulbul:v3',
      speaker: tts.speaker,
      pace: 1.0,
      speech_sample_rate: 22050,
      enable_preprocessing: true,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Object.assign(new Error(`tts_${res.status}: ${(await res.text()).slice(0, 200)}`), { status: 502 });
  const data = await res.json();
  if (!data.audios?.[0]) throw Object.assign(new Error('tts_empty'), { status: 502 });
  return Buffer.from(data.audios[0], 'base64');
}

/* ---------- speech to text ---------- */
export async function transcribe(audio, mimeType, names = [], lang = 'hinglish') {
  const { stt } = config();
  if (!stt) throw Object.assign(new Error('key_not_set'), { status: 400 });

  const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
  const form = new FormData();
  form.append('file', new Blob([audio], { type: mimeType }), `speech.${ext}`);
  form.append('model', 'saaras:v4');
  // Hinglish → romanised text; Hindi → Devanagari; English → English
  form.append('mode', env('STT_MODE', lang === 'hinglish' ? 'translit' : 'transcribe'));
  form.append('language_code', lang === 'en' ? 'en-IN' : 'hi-IN');
  // worker names help the model spell them correctly
  if (names.length) form.append('keyterms', JSON.stringify(names.slice(0, 50)));

  const res = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: { 'api-subscription-key': stt.key },
    body: form,
  });
  if (!res.ok) throw Object.assign(new Error(`stt_failed: ${res.status} ${await res.text()}`), { status: 502 });
  const data = await res.json();
  return data.transcript || '';
}

/* ---------- LLM chat (OpenAI-compatible) ---------- */
export async function chatJSON(system, user) {
  const { llm } = config();
  if (!llm) throw Object.assign(new Error('key_not_set'), { status: 400 });

  const res = await fetch(`${llm.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${llm.key}`,
      'api-subscription-key': llm.key,
    },
    body: JSON.stringify({
      model: llm.model,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw Object.assign(new Error(`llm_failed: ${res.status} ${await res.text()}`), { status: 502 });
  const data = await res.json();
  return extractJSON(data.choices?.[0]?.message?.content || '');
}

// Models sometimes wrap JSON in ```fences``` or add thinking text first.
export function extractJSON(text) {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('llm_no_json');
  return JSON.parse(cleaned.slice(start, end + 1));
}
