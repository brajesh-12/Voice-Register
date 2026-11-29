# Voice Register

A voice-first register for small contractors: daily labour attendance (haazri),
advances, payments and wage statements (hisaab) — by speaking in Hindi / Hinglish.

> "Aaj sab aaye, sirf Mohan aur Pappu nahi aaye. Suresh ne 500 advance liya."
> → one sentence updates the whole register, with a confirm step before saving.

## Run it (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000** in Chrome. No API keys are needed: the app starts in
**Basic mode** (Chrome speech recognition + a built-in Hinglish parser).
Tap **"Sample register dekho"** to load demo data.

## AI mode (optional)

Copy `.env.example` to `.env` and add a Sarvam key, then run the same command.

| Mode | Speech to text | Understanding |
|---|---|---|
| Basic (no keys) | Chrome Web Speech (hi-IN) | Rule-based parser (`src/lib/rules.js`) |
| AI (`SARVAM_API_KEY`) | Sarvam `saaras:v4` | Sarvam `sarvam-105b` (or any OpenAI-compatible LLM) |

If the AI is unavailable or fails, the app falls back to Basic mode automatically.
The AI only interprets speech; every name, amount and date it returns is validated
on the server, and all money is calculated in code (`src/lib/hisaab.js`).

## Develop without Docker

```bash
npm install
npm run server   # API on :3000
npm run dev      # app on :5173 (proxies /api to :3000)
```

## Structure

```
server/            Express API — keys stay here
  index.js         /api/status, /api/transcribe, /api/understand
  providers.js     Sarvam STT + OpenAI-compatible LLM
  understand.js    prompt + validation of AI output
src/
  lib/rules.js     Basic-mode Hinglish parser (also handles Devanagari)
  lib/hisaab.js    all wage / advance / payment math
  lib/api.js       AI first, rules as fallback
  components/      VoiceSheet (listen → understand → confirm), illustrations
  screens/         onboarding, register, hisaab
```
