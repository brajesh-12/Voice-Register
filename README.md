# Bol Khata — Voice Register

A voice-first register for small contractors: daily labour attendance (haazri),
overtime, advances, payments and wage statements (hisaab), by speaking in
**English, Hinglish or Hindi**.

> "Aaj sab aaye, sirf Mohan aur Pappu nahi aaye."
> "Suresh ne paanch sau advance liya."
> "Is hafte Suresh ka kitna banta hai?"

One sentence updates the whole day's register. Anything involving money is
shown on a confirm card **and read aloud** before it is saved, and every save
can be undone.

## Try it online

- **Live demo:** https://voice-register.onrender.com
- **Demo video (3 min):** https://youtu.be/Ops27lZz3dI

The live demo runs in **Basic mode** (no API keys), exactly like a fresh
`docker compose up`. Open it in **Google Chrome** and allow the microphone.

- It is on Render's free plan, so after 15 minutes without visitors it sleeps:
  the **first visit can take up to a minute** to load. After that it is fast.
- Pick a language, then tap **"Sample register dekho" / "See a sample register"**.
  Your data stays in your own browser; other visitors don't see it.
- AI mode (Sarvam speech, understanding and voice) is shown in the video; to run
  it yourself, add a key as described in [AI mode](#ai-mode-optional).

## Run it (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000** in **Google Chrome** (the mic in Basic mode uses
Chrome's speech recognition; in other browsers you can still type).

- No API keys are needed. The app starts in **Basic mode** and the server logs
  `Basic mode (no API key set)`.
- Pick a language, then tap **"Sample register dekho" / "See a sample register"**
  to load 3 months of demo data for 13 workers (up to yesterday; today is left empty to try it).

## What you can say

| | Hinglish | English | हिंदी |
|---|---|---|---|
| Attendance | Aaj sab aaye, sirf Mohan nahi aaya | Everyone came today except Mohan | आज सब आए, सिर्फ़ मोहन नहीं आया |
| Half day / overtime | Ramesh aadha din aaya · Raju ne 2 ghante overtime kiya | Raju did 2 hours overtime | राजू ने 2 घंटे ओवरटाइम किया |
| Money | Suresh ne paanch sau advance liya · Ram ko teen hazaar de diye | Paid 3000 to Ram | राम को 3000 दे दिए |
| New worker | Nayi labour aayi, Kishan, 600 dihadi | New worker Kishan 650 per day | नया लेबर किशन 650 रोज़ |
| Wage change | Ram ki dihadi 1 December se 750 | From next month Ram's wage is 800 | राम की दिहाड़ी 1 दिसंबर से 750 |
| Questions | Sonu ko advance kab diya tha? · Kiska kiska overtime hai? | Who took the most leave? | मोहन कब कब नहीं आया? |

Spoken amounts work too: *paanch sau*, *dhai hazaar*, *saadhe teen hazaar*, *two thousand*.

## Features

- **Register**: one-sentence attendance, half days, overtime (with a custom or
  automatic hourly rate), advances, tap-to-edit any day.
- **Hisaab**: this week, any month, or one person since the start; search, sort,
  green earned / red due, and **share on WhatsApp**.
- **Wage changes from a date**: older days keep the old rate, so a change in the
  middle of a month is split correctly ("10 din × ₹700 + 8 din × ₹750").
- **Questions** answered from the data: dues, days, overtime, who was absent,
  who took the most leave, when an advance was given, and more.
- **Undo** after every save, **edit/remove** workers, multiple sites.
- **Three languages** across the whole app, chosen on the first screen.

## AI mode (optional)

Copy `.env.example` to `.env`, add a Sarvam key, and run the same command.

| Mode | Speech to text | Understanding |
|---|---|---|
| Basic (no keys) | Chrome Web Speech | Rule-based parser (`src/lib/rules.js`) |
| AI (`SARVAM_API_KEY`) | Sarvam `saaras:v4` | Sarvam `sarvam-105b` (or any OpenAI-compatible LLM) |

Spoken replies: the browser voice in Basic mode, Sarvam's Bulbul voice in AI mode.
Replies are rewritten for listening ("₹15,867" → "15867 रुपये"), and Hinglish
replies are spoken from their Devanagari version so Hindi voices pronounce them naturally.

AI mode understands free-form speech and answers **open questions** such as
"Kis din sabse kam log aaye?" by reading tables the app has already calculated.

**The AI never does the money maths.** It only works out *what* was said. Every
name, amount and date it returns is validated on the server, all wages and dues
are calculated in plain code (`src/lib/hisaab.js`), and if the AI fails or is
slow, the app falls back to Basic mode. A typical command costs about ₹0.05.

## Develop without Docker

```bash
npm install
npm run server   # API on :3000
npm run dev      # app on :5173 (proxies /api to :3000)
```

## Structure

```
server/              Express API (keys stay on the server)
  index.js           /api/status, /api/transcribe, /api/understand, /api/ask
  providers.js       Sarvam speech-to-text + OpenAI-compatible LLM
  understand.js      prompts + validation of AI output
src/
  lib/rules.js       Basic-mode parser: Hinglish, English, Devanagari, spoken numbers
  lib/hisaab.js      all wage / overtime / advance / payment maths, rate history
  lib/answers.js     answers to spoken questions, in three languages
  lib/facts.js       calculated tables sent to the AI for open questions
  lib/i18n.js        English / Hinglish / Hindi text
  lib/speech.js      mic (with silence detection) and spoken replies
  lib/api.js         AI first, rules as the safety net
  components/        VoiceSheet (listen → understand → confirm), MicButton, pickers
  screens/           onboarding, register, hisaab
```

Data is stored in the browser (localStorage) for this prototype.
