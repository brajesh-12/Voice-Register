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
- {"type":"add_worker","name":"Name","wage":number}                       // new labour with daily wage
One sentence can produce several ops. "aadha din" = half. "kal" = yesterday. Default date is TODAY.
A correction like "galti se present laga, X nahi aaya tha" is a "set" with the corrected status.

Shape for questions:
{"kind":"query","query":{"type":"due|advance|hisaab|count","workerId":"id or null","period":"week|month|all","date":"YYYY-MM-DD"}}
- due: how much is owed to someone ("kitna banta hai", "kitna dena hai")
- advance: total advance of someone
- hisaab: a statement to see or share ("X ka hisaab", "sabka hisaab") — workerId null means everyone
- count: how many came on a date ("kitne log aaye")
Default period: week for due, all for advance, month for hisaab.

If the sentence is not about the register: {"kind":"unknown"}`;

const STATUS = new Set(['present', 'absent', 'half']);
const QUERY = new Set(['due', 'advance', 'hisaab', 'count']);
const PERIOD = new Set(['week', 'month', 'all']);
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const money = (n) => Number.isFinite(Number(n)) && Number(n) > 0 && Number(n) < 10_000_000;

export async function understand(text, workers, today) {
  const list = workers.map((w) => `${w.id}: ${w.name}${w.aliases?.length ? ` (also: ${w.aliases.join(', ')})` : ''}`).join('\n');
  const yesterday = shiftDay(today, -1);
  const user = `TODAY: ${today}\nYESTERDAY: ${yesterday}\nWORKERS:\n${list || '(none yet)'}\n\nSENTENCE: ${text}`;
  const raw = await chatJSON(SYSTEM, user);
  return validate(raw, workers, today);
}

export function validate(raw, workers, today) {
  const ids = new Set(workers.map((w) => w.id));
  const okId = (id) => ids.has(id);
  const date = (d) => (isDate(d) ? d : today);

  if (raw?.kind === 'query' && QUERY.has(raw.query?.type)) {
    const q = raw.query;
    return {
      kind: 'query',
      query: {
        type: q.type,
        workerId: okId(q.workerId) ? q.workerId : null,
        period: PERIOD.has(q.period) ? q.period : q.type === 'due' ? 'week' : q.type === 'advance' ? 'all' : 'month',
        date: date(q.date),
      },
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
