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
  rec.onend = () => onFinal?.(finalText);
  rec.start();
  return () => rec.stop();
}

// AI mode: record raw audio and send it to the server (Sarvam).
// Returns a stop() function; onDone receives the recorded Blob.
export async function record({ onDone, onError, maxMs = 15000 }) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      onDone(new Blob(chunks, { type: (rec.mimeType || 'audio/webm').split(';')[0] }));
    };
    rec.start();
    const timer = setTimeout(() => rec.state === 'recording' && rec.stop(), maxMs);
    return () => { clearTimeout(timer); if (rec.state === 'recording') rec.stop(); };
  } catch {
    onError?.(t('vs_mic_permission'));
    return () => {};
  }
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
