// Basic-mode speech: Chrome's built-in recognition, no key needed.
// AI mode records audio and sends it to Sarvam via the server.
import { getLanguage, setLanguage, speechLang, t } from './i18n.js';

const Recognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechSupported = Boolean(Recognition);

export function listen({ onPartial, onFinal, onError, lang = speechLang() }) {
  if (!Recognition) {
    onError?.(t('no_mic_support'));
    return () => {};
  }
  const rec = new Recognition();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  let finalText = '';
  rec.onresult = (e) => {
    let interim = '';
    for (const r of e.results) {
      if (r.isFinal) finalText = r[0].transcript;
      else interim += r[0].transcript;
    }
    onPartial?.(finalText || interim);
  };
  rec.onerror = (e) => onError?.(e.error === 'not-allowed' ? t('vs_mic_permission') : t('vs_no_voice'));
  let cancelled = false;
  rec.onend = () => { if (!cancelled) onFinal?.(finalText); };
  rec.start();
  // stop() delivers what was heard; stop(true) throws it away (sheet closed)
  return (throwAway = false) => {
    cancelled = throwAway;
    if (throwAway) rec.abort(); else rec.stop();
  };
}

// AI mode: record raw audio and send it to the server (Sarvam).
// Listens to the loudness while recording, so silence is never sent:
// without a voice, speech-to-text tends to "hear" the worker names we give it as hints.
// - stops by itself ~1.8 s after the person stops talking
// - gives up after 7 s if nobody speaks (onSilent)
// Returns stop(discard): stop() sends what was said, stop(true) throws it away (sheet closed).
export async function record({ onDone, onSilent, onError, maxMs = 15000 }) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    onError?.(t('vs_mic_permission'));
    return () => {};
  }
  const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((x) => MediaRecorder.isTypeSupported?.(x)) || '';
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  let discard = false;
  let voiceMs = 0; // how long the sound was loud enough to be speech
  let quietSince = Date.now();
  const startedAt = Date.now();

  // loudness meter
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  const meter = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    const rms = Math.sqrt(buf.reduce((x, v) => x + v * v, 0) / buf.length);
    const now = Date.now();
    if (rms > 0.02) { voiceMs += 100; quietSince = now; }
    if (rec.state !== 'recording') return;
    if (voiceMs >= 300 && now - quietSince > 1800) rec.stop(); // finished speaking
    else if (voiceMs < 300 && now - startedAt > 7000) rec.stop(); // never spoke
  }, 100);

  const cleanup = () => {
    clearInterval(meter);
    clearTimeout(timer);
    stream.getTracks().forEach((x) => x.stop());
    ctx.close().catch(() => {});
  };
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    cleanup();
    if (discard) return;
    if (voiceMs < 300) { onSilent?.(); return; }
    onDone(new Blob(chunks, { type: (rec.mimeType || 'audio/webm').split(';')[0] }));
  };
  rec.start();
  const timer = setTimeout(() => rec.state === 'recording' && rec.stop(), maxMs);
  return (throwAway = false) => {
    discard = throwAway;
    if (rec.state === 'recording') rec.stop();
    else if (throwAway) cleanup();
  };
}

export const recordingSupported =
  typeof window !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined';

/* ---------- spoken replies ---------- */
// Build a reply in the language it will be SPOKEN in. Hinglish is shown in English
// letters, but Hindi voices read Devanagari far better, so it is spoken in Hindi.
export function inSpokenLanguage(build) {
  const shown = getLanguage();
  if (shown !== 'hinglish') return build();
  setLanguage('hi');
  try { return build(); } finally { setLanguage(shown); }
}

const MONTHS_EN = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Sept: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
const MONTHS_HI = { 'जन॰': 'जनवरी', 'फ़र॰': 'फ़रवरी', 'फ़र': 'फ़रवरी', 'अप्रैल': 'अप्रैल', 'जुल॰': 'जुलाई', 'अग॰': 'अगस्त', 'सित॰': 'सितंबर', 'अक्तू॰': 'अक्तूबर', 'अक्टू॰': 'अक्टूबर', 'नव॰': 'नवंबर', 'दिस॰': 'दिसंबर' };

// Screen text → something that sounds right: "10 दिन × ₹700 + 11 घंटे OT = ₹15,867"
// → "10 दिन, 700 रुपये रोज़ के हिसाब से, और 11 घंटे ओवरटाइम, कुल 15867 रुपये"
export function forSpeech(text, lang = getLanguage()) {
  const hi = lang !== 'en';
  let s = text.replace(/\*/g, '');
  s = s.replace(/₹\s?([\d,]+(\.\d+)?)/g, (_, n) => `${n.replace(/,/g, '')} ${hi ? 'रुपये' : 'rupees'}`);
  s = s.replace(/\s*×\s*([\d.]+ (रुपये|rupees))/g, hi ? ', $1 रोज़ के हिसाब से' : ' at $1 a day');
  s = s.replace(/\/(din|day|दिन)\b/g, hi ? ' रोज़' : ' a day').replace(/\/(ghanta|hour|घंटा)/g, hi ? ' प्रति घंटा' : ' an hour');
  s = s.replace(/\bOT\b/g, hi ? 'ओवरटाइम' : 'overtime');
  s = s.replace(/\s*=\s*/g, hi ? ', कुल ' : ', total ').replace(/\s*\+\s*/g, hi ? ', और ' : ', plus ');
  s = s.replace(/→|·|[()]/g, ', ').replace(/\s*,\s*(,\s*)+/g, ', ').replace(/\s{2,}/g, ' ');
  s = s.replace(/\s*,\s*([।.?!:])/g, '$1').replace(/\s+,/g, ',').replace(/,\s*$/, '');
  // "20.5 दिन" → "साढ़े 20 दिन", "20.5 days" → "20 and a half days"
  s = s.replace(/\b(\d+)\.5\b/g, hi ? 'साढ़े $1' : '$1 and a half');
  if (hi) for (const [k, v] of Object.entries(MONTHS_HI)) s = s.split(k).join(v);
  else s = s.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/g, (m) => MONTHS_EN[m]);
  return s.trim();
}

// AI mode: Sarvam's Bulbul voice (natural Indian voices). Otherwise, or if it fails: the browser voice.
let aiVoice = false;
export function setAiVoice(on) { aiVoice = Boolean(on); }
let playing = null;
let turn = 0;

export function stopSpeaking() {
  turn++;
  try { window.speechSynthesis.cancel(); } catch { /* no speech output */ }
  if (playing) { playing.pause(); playing = null; }
}

function browserSay(text) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLang();
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch { /* speech output unavailable */ }
}

export async function speak(text) {
  stopSpeaking();
  const mine = turn;
  const spokenLang = getLanguage() === 'en' ? 'en' : 'hi';
  const line = forSpeech(text, spokenLang);
  if (!line) return;
  if (aiVoice) {
    try {
      const res = await fetch('/api/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: line, lang: spokenLang }),
      });
      if (!res.ok) throw new Error('tts');
      const url = URL.createObjectURL(await res.blob());
      if (mine !== turn) return; // something newer started meanwhile
      playing = new Audio(url);
      playing.onended = () => URL.revokeObjectURL(url);
      await playing.play();
      return;
    } catch {
      if (mine !== turn) return;
    }
  }
  browserSay(line);
}
