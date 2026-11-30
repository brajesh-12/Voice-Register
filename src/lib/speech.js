// Basic-mode speech: Chrome's built-in recognition, no key needed.
// AI mode records audio and sends it to Sarvam via the server.
import { speechLang, t } from './i18n.js';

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

export function speak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLang();
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch { /* speech output unavailable */ }
}
