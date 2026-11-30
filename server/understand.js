// AI understanding: sentence → register operations or a question.
// The LLM only interprets. Every id, amount and date it returns is checked
// here before the app shows the confirm card. No math happens in the LLM.

import { chatJSON } from './providers.js';

const SYSTEM = `You turn a site supervisor's spoken Hindi/Hinglish/English sentence into JSON for a labour attendance register (haazri).
Reply with ONE JSON object only, no prose.

Use worker ids from the WORKERS list. Match names loosely (spelling mistakes, Devanagari, nicknames).
If a spoken name could be two workers (e.g. Ramesh/Rakesh) and you cannot tell, put it in "ambiguous" instead of guessing.
If a name matches nobody, list it in "unknown_names".

Shape for changes:
{"kind":"ops","ops":[...],"ambiguous":[{"heard":"...","options":["id1","id2"]}],"unknown_names":["..."]}
Allowed ops:
- {"type":"all_except","date":"YYYY-MM-DD","absent":[ids],"half":[ids]}   // "sab aaye, sirf X nahi aaya"
- {"type":"set","date":"YYYY-MM-DD","workerId":"id","status":"present|absent|half"}
- {"type":"advance","date":"YYYY-MM-DD","workerId":"id","amount":number}   // advance / udhaar taken
- {"type":"payment","date":"YYYY-MM-DD","workerId":"id","amount":number}   // wages paid ("ko 3000 de diye")
- {"type":"add_worker","name":"Name","wage":number}                       // new labour joining, with daily wage: "naya/nayi/naye labour aaya/aayi, Kishan, 600 dihadi", "new worker Kishan 650 per day". A new person is NOT in WORKERS and is NOT an unknown name; "aaya" here does not mean attendance
- {"type":"wage_change","workerId":"id","wage":number,"from":"YYYY-MM-DD"}  // an EXISTING worker's daily wage changes from a date: "Ram ki dihadi 1 December se 750", "agle mahine se 800" (from = first day of next month), "aaj se" (from = today). Older days keep the old wage.
- {"type":"overtime","date":"YYYY-MM-DD","workerId":"id","hours":number}  // extra hours after a FULL day ("2 ghante overtime"); never with half day
One sentence can produce several ops. "aadha din" = half. "Ram ne 500 liye" (took money, no "advance" word) = advance; "Ram ko 500 diye" (gave) = payment. "kal" = yesterday. Default date is TODAY.
Past tense does NOT mean yesterday: "nahi aaye the", "aaya tha", "diye the" still mean TODAY unless the sentence says kal / yesterday / a date.
Questions about everyone ("kitne logon ne overtime kiya", "sabka advance") have no workerId: use type "who" with the right status, or "total_due".
A correction like "galti se present laga, X nahi aaya tha" is a "set" with the corrected status.

Shape for questions:
{"kind":"query","query":{"type":"...","workerId":"id or null","period":"week|month|last_week|last_month|all","date":"YYYY-MM-DD","status":"...","metric":"..."}}
Question types:
- due: how much is owed to one person ("kitna banta hai")            [workerId, period]
- total_due: how much is owed to everyone ("kul kitna dena hai")     [period]
- advance: total advance of one person                               [workerId, period]
- hisaab: a statement to see or share; workerId null = everyone      [period]
- days: how many days a person came ("kitne din aaya")               [workerId, period]
- overtime: one person's overtime hours ("kitna overtime kiya")      [workerId, period]
- wage: a person's daily wage ("dihadi kitni hai")                   [workerId]
- count: how many came on a day ("aaj kitne log aaye")               [date]
- team_size: how many workers on the site                            []
- when_advance / when_paid: when advance / wages were given          [workerId]
- last_seen: when a person last came                                 [workerId]
- dates_status: which dates a person was absent|half|overtime        [workerId, status, period]
- who: who was absent|half|present|overtime|advance|due              [status, and date OR period]
- top: who has the most absent|overtime|advance|due|days            [metric, period]
Defaults: week for due/total_due, all for advance, month for hisaab/days/overtime/top/dates_status.
"pichle mahine" = last_month, "pichle hafte" = last_week. For "who" on a day ("aaj", "kal") give date, not period.

If it IS a question about the register but fits none of the types above (e.g. "which day did the fewest people come", "did Ram earn more in October or November", "who never took leave"): {"kind":"open"}
If the sentence is not about the register: {"kind":"unknown"}`;

// Open questions: the app sends tables it has already calculated; the model only reads them.
const ASK = `You answer a site supervisor's question about his labour register, using ONLY the FACTS given.
The FACTS were calculated by the app and are correct. Rules:
- Copy numbers exactly as they appear in FACTS. Do not add up, multiply or estimate new totals.
  Comparing two numbers from FACTS (bigger/smaller, who is first) is fine.
- If FACTS do not contain the answer, say so in one short sentence and suggest what can be asked instead.
- Answer in 1-2 short sentences, like a helpful munshi. Use ₹ for money. Mention names and dates when relevant.
- Reply in the LANGUAGE given: en = simple English; hinglish = Hindi written in English letters; hi = Hindi in Devanagari.
If LANGUAGE is hinglish, also give the same answer in Devanagari script in "spoken" (it is read aloud by a Hindi voice).
Reply with JSON only: {"answer":"...","spoken":"...","found":true|false}`;

export async function ask(question, facts, lang) {
  const raw = await chatJSON(ASK, `LANGUAGE: ${lang}\n\nFACTS:\n${facts}\n\nQUESTION: ${question}`);
  const answer = typeof raw?.answer === 'string' ? raw.answer.trim().slice(0, 600) : '';
  if (!answer) throw Object.assign(new Error('empty_answer'), { status: 502 });
  const spoken = typeof raw?.spoken === 'string' && raw.spoken.trim() ? raw.spoken.trim().slice(0, 600) : undefined;
  return { kind: 'open', text: answer, spoken, found: raw.found !== false, source: 'ai' };
}

const STATUS = new Set(['present', 'absent', 'half']);
const QUERY = new Set(['due', 'total_due', 'advance', 'hisaab', 'days', 'overtime', 'wage', 'count', 'team_size', 'when_advance', 'when_paid', 'last_seen', 'dates_status', 'who', 'top']);
const PERIOD = new Set(['week', 'month', 'last_week', 'last_month', 'all']);
const Q_STATUS = new Set(['absent', 'half', 'present', 'overtime', 'advance', 'due']);
const METRIC = new Set(['absent', 'overtime', 'advance', 'due', 'days']);
const DEFAULT_PERIOD = { due: 'week', total_due: 'week', advance: 'all' };
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const money = (n) => Number.isFinite(Number(n)) && Number(n) > 0 && Number(n) < 10_000_000;

// kal / yesterday / parso / a date / weekday — words that move an entry off today
const SAYS_A_DAY = /(\bkal\b|kal\s|yesterday|\bparso|tarikh|tareekh|\bdate\b|कल|परसों|तारीख|\d{1,2}\s*(st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|tarikh|तारीख)|monday|tuesday|wednesday|thursday|friday|saturday|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar|ravivar|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार)/i;

export async function understand(text, workers, today) {
  // The model sees short ids (w1, w2…): long random ids get copied wrongly.
  const short = workers.map((w, i) => ({ ...w, id: `w${i + 1}`, realId: w.id }));
  const list = short.map((w) => `${w.id}: ${w.name}${w.aliases?.length ? ` (also: ${w.aliases.join(', ')})` : ''}`).join('\n');
  const yesterday = shiftDay(today, -1);
  const [y, m] = today.split('-').map(Number);
  const nextMonth = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`;
  const user = `TODAY: ${today}\nYESTERDAY: ${yesterday}\nTOMORROW: ${shiftDay(today, 1)}\nNEXT MONTH STARTS: ${nextMonth}\nWORKERS:\n${list || '(none yet)'}\n\nSENTENCE: ${text}`;
  const raw = await chatJSON(SYSTEM, user);
  console.log(`[AI] "${text}" → ${JSON.stringify(raw)}`);
  const result = validate(toRealIds(raw, short), workers, today);
  // Safety: only move away from today if the sentence names another day
  if (result.kind === 'ops' && !SAYS_A_DAY.test(text)) {
    result.ops = result.ops.map((o) => (o.date && o.date !== today ? { ...o, date: today } : o));
  }
  return result;
}

// w3 → real id. Also accepts a worker's name, in case the model writes names.
function toRealIds(value, short) {
  const byKey = new Map();
  for (const w of short) {
    byKey.set(w.id.toLowerCase(), w.realId);
    byKey.set(w.realId.toLowerCase(), w.realId);
    byKey.set(w.name.toLowerCase(), w.realId);
  }
  const walk = (v, key) => {
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, k)]));
    // only id fields are mapped (workerId, absent, half, options)
    if (typeof v === 'string' && ['workerId', 'absent', 'half', 'options'].includes(key)) return byKey.get(v.trim().toLowerCase()) || v;
    return v;
  };
  return walk(value);
}

export function validate(raw, workers, today) {
  const ids = new Set(workers.map((w) => w.id));
  const okId = (id) => ids.has(id);
  const date = (d) => (isDate(d) ? d : today);

  if (raw?.kind === 'query' && !QUERY.has(raw.query?.type)) return { kind: 'open', source: 'ai' };
  if (raw?.kind === 'query') {
    const q = { ...raw.query };
    // A per-person question asked about everyone → the "who" answer for the whole team
    if (!okId(q.workerId)) {
      const asWho = { overtime: 'overtime', advance: 'advance', days: 'present', dates_status: q.status };
      if (asWho[q.type]) { q.status = asWho[q.type]; q.type = 'who'; if (!PERIOD.has(q.period)) q.period = 'month'; }
      else if (q.type === 'due') q.type = 'total_due';
      else if (['wage', 'when_advance', 'when_paid', 'last_seen'].includes(q.type)) return { kind: 'open', source: 'ai' };
    }
    const query = {
      type: q.type,
      workerId: okId(q.workerId) ? q.workerId : null,
      period: PERIOD.has(q.period) ? q.period : DEFAULT_PERIOD[q.type] || 'month',
      date: date(q.date),
    };
    if (q.type === 'who' || q.type === 'dates_status') query.status = Q_STATUS.has(q.status) ? q.status : 'absent';
    if (q.type === 'top') query.metric = METRIC.has(q.metric) ? q.metric : 'due';
    // "who" is about one day unless a week/month was asked for
    if (q.type === 'who' && !PERIOD.has(q.period)) delete query.period;
    if (q.type === 'who' && query.period) delete query.date;
    return {
      kind: 'query',
      query,
      ambiguous: cleanAmbiguous(raw.ambiguous, okId),
      source: 'ai',
    };
  }

  if (raw?.kind === 'ops' && Array.isArray(raw.ops)) {
    const ops = [];
    for (const op of raw.ops) {
      if (op?.type === 'all_except') {
        ops.push({
          type: 'all_except',
          date: date(op.date),
          absent: (op.absent || []).filter(okId),
          half: (op.half || []).filter(okId),
        });
      } else if (op?.type === 'set' && okId(op.workerId) && STATUS.has(op.status)) {
        ops.push({ type: 'set', date: date(op.date), workerId: op.workerId, status: op.status });
      } else if ((op?.type === 'advance' || op?.type === 'payment') && okId(op.workerId) && money(op.amount)) {
        ops.push({ type: op.type, date: date(op.date), workerId: op.workerId, amount: Math.round(Number(op.amount)) });
      } else if (op?.type === 'overtime' && okId(op.workerId) && Number(op.hours) > 0 && Number(op.hours) <= 16) {
        ops.push({ type: 'overtime', date: date(op.date), workerId: op.workerId, hours: Math.round(Number(op.hours) * 2) / 2 });
      } else if (op?.type === 'wage_change' && okId(op.workerId) && money(op.wage) && isDate(op.from)) {
        ops.push({ type: 'wage_change', workerId: op.workerId, wage: Math.round(Number(op.wage)), from: op.from });
      } else if (op?.type === 'add_worker' && typeof op.name === 'string' && op.name.trim() && money(op.wage)) {
        ops.push({ type: 'add_worker', name: op.name.trim(), wage: Math.round(Number(op.wage)) });
      }
    }
    const ambiguous = cleanAmbiguous(raw.ambiguous, okId);
    const unknownNames = (raw.unknown_names || []).filter((n) => typeof n === 'string').slice(0, 5);
    if (ops.length || ambiguous.length || unknownNames.length) {
      return { kind: 'ops', ops, ambiguous, unknownNames, source: 'ai' };
    }
  }
  if (raw?.kind === 'open') return { kind: 'open', source: 'ai' };
  return { kind: 'unknown', source: 'ai' };
}

function cleanAmbiguous(list, okId) {
  return (Array.isArray(list) ? list : [])
    .map((a) => ({ heard: String(a?.heard || ''), options: (a?.options || []).filter(okId) }))
    .filter((a) => a.options.length > 1);
}

function shiftDay(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
