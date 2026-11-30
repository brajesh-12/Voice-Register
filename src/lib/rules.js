// Basic-mode parser: turns a Hinglish, Hindi or English sentence into register
// operations without any API key. Handles romanised text and Devanagari (Chrome's hi-IN
// speech recognition returns Devanagari).

import { addDays, todayKey } from './dates.js';

/* ---------- Devanagari → rough Latin ---------- */
const VOWELS = { 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऋ': 'ri' };
const MATRAS = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri' };
const CONS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd',
  'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y',
  'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
};
const DIGITS = '०१२३४५६७८९';

function transliterateWord(word) {
  let out = '';
  const chars = [...word];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const next = chars[i + 1];
    if (CONS[c]) {
      out += CONS[c];
      if (next === '़') i++; // nukta: ज़ फ़ read like ज फ
      if (chars[i + 1] === '्') { i++; continue; }
      const after = chars[i + 1];
      if (MATRAS[after]) { out += MATRAS[after]; i++; }
      else out += 'a';
    } else if (VOWELS[c]) out += VOWELS[c];
    else if (c === 'ं' || c === 'ँ') out += 'n';
    else if (DIGITS.includes(c)) out += DIGITS.indexOf(c);
    else if (c === 'ः' || c === '़') continue;
    else out += c;
  }
  // drop the inherent final "a" (सुरेश → suresh, not suresha)
  if (/[^aeiou]a$/.test(out) && out.length > 2) out = out.slice(0, -1);
  return out;
}

const DEVANAGARI = /[ऀ-ॿ]/;

/* ---------- normalising for comparison ---------- */
export function norm(token) {
  let t = token.toLowerCase();
  if (DEVANAGARI.test(t)) t = transliterateWord(t);
  return t
    .replace(/[^a-z0-9]/g, '')
    .replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/oo+/g, 'u')
    .replace(/ii+/g, 'i').replace(/uu+/g, 'u')
    .replace(/w/g, 'v').replace(/ph/g, 'f').replace(/sh/g, 's');
}

function tokenize(text) {
  return text
    .replace(/[₹]/g, ' ')
    .split(/[\s,.;!?।\-]+/)
    .filter(Boolean)
    .map((raw) => raw.replace(/['’]s$/i, '')) // "Ram's" → "Ram"
    .map((raw) => ({ raw, n: norm(raw) }))
    .reduce(joinSpokenNumbers, []);
}

/* ---------- spoken amounts ----------
   "paanch sau" → 500, "teen hazaar" → 3000, "dhai hazaar" → 2500,
   "do hazaar paanch sau" → 2500, "saadhe teen hazaar" → 3500, "five hundred" → 500.
   Only joined when a multiplier (sau / hazaar / lakh) follows, so "do ghante" stays "do". */
const UNITS = {
  ek: 1, do: 2, tin: 3, char: 4, panch: 5, pach: 5, chhe: 6, che: 6, chah: 6, sat: 7, ath: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, pandrah: 15, bis: 20, pachis: 25, tis: 30, chalis: 40, pachas: 50,
  one: 1, tvo: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  tventy: 20, thirty: 30, forty: 40, fifty: 50,
  dedh: 1.5, dhai: 2.5, adhai: 2.5,
};
const TENS = new Set(['bis', 'pachis', 'tis', 'chalis', 'pachas', 'tventy', 'thirty', 'forty', 'fifty']);
const MULT = { sau: 100, so: 100, hundred: 100, hazar: 1000, hajar: 1000, thousand: 1000, lakh: 100000, lac: 100000 };
const isDigits = (t) => /^\d+$/.test(t.raw);
const unitOf = (t) => (isDigits(t) ? Number(t.raw) : UNITS[t.n]);

function joinSpokenNumbers(out, tok) {
  // Look back at what we've built so far and extend a number if this token is a multiplier
  // ("paanch" + "sau") or a small part that follows one ("teen sau" + "pachas").
  const last = out[out.length - 1];
  const prev = out[out.length - 2];
  const mult = MULT[tok.n];
  if (mult && last && unitOf(last) !== undefined && !last.spoken) {
    // "saadhe teen" + "hazaar" → 3.5 × 1000
    const half = prev && /^(sadhe|sade)$/.test(prev.n) ? 0.5 : 0;
    if (half) out.splice(out.length - 2, 1);
    const value = (unitOf(last) + half) * mult;
    // "do hazaar" already built, now "paanch sau": add to it
    const before = out[out.length - 2];
    if (before?.spoken && before.lastMult > mult) {
      out.splice(out.length - 1, 1);
      before.total += value;
      before.lastMult = mult;
      before.raw = before.n = String(before.total);
      return out;
    }
    out[out.length - 1] = { raw: String(value), n: String(value), spoken: true, total: value, lastMult: mult };
    return out;
  }
  if (mult === 1000 || mult === 100000) {
    // "hazaar rupaye" on its own = 1000
    if (!last || unitOf(last) === undefined) {
      out.push({ raw: String(mult), n: String(mult), spoken: true, total: mult, lastMult: mult });
      return out;
    }
  }
  if (last?.spoken && last.lastMult >= 100 && (TENS.has(tok.n) || (isDigits(tok) && Number(tok.raw) < last.lastMult))) {
    // "teen sau pachas" → 350, "do hazaar 500" → 2500
    last.total += unitOf(tok);
    last.lastMult = 1;
    last.raw = last.n = String(last.total);
    return out;
  }
  out.push(tok);
  return out;
}

/* ---------- keyword tests (on normalised tokens) ----------
   norm() turns w→v and sh→s, so English words appear here as "vho", "vik" (week), "hov". */
const is = {
  arrive: (t) => /^(aye|aya|ayi|ae|ai|aa|present|hazir|came|come|vorked|vork)$/.test(t),
  not: (t) => /^(nahi|nahin|nai|nhi|na|not|didnt|absent|off|missed)$/.test(t),
  only: (t) => /^(sirf|sirph|bas|except|but|apart|chod|chhod|chodke|chhodke|siva|sivay)$/.test(t),
  all: (t) => /^(sab|sabi|sabhi|sare|all|everyone|everybody)$/.test(t),
  half: (t) => /^(adha|adhe|adh|half)$/.test(t),
  advance: (t) => /(advan|edvan|edavan|udhar)/.test(t),
  pay: (t) => /^(diye|diya|dia|de|die|payment|paid|gave|given|pay|bhugtan)$/.test(t),
  hisaab: (t) => /^(hisab|hisaba|hisabh|statement|account|accounts)$/.test(t),
  howMuch: (t) => /^(kitna|kitne|kitni|kitana|kitane|hov)$/.test(t),
  people: (t) => /^(log|logo|logon|people)$/.test(t),
  attendance: (t) => /^(hazri|haziri|hajri|haazri|attendance|hajiri)$/.test(t),
  week: (t) => /(hafte|hafta|hapte)/.test(t) || /^(vik|viks|vikly)$/.test(t),
  month: (t) => /(mahine|mahina|month)/.test(t),
  yesterday: (t) => t === 'kal' || t === 'yesterday',
  today: (t) => /^(aj|today)$/.test(t),
  previous: (t) => /^(pichle|pichla|pichli|pichhle|pichhla|last|purane)$/.test(t),
  overtime: (t) => /^(overtime|ovartime|ovartaim|ot|extra)$/.test(t) || /^ovarat/.test(t),
  hours: (t) => /^(ghante|ghanta|ghanton|gante|ganta|hour|hours|hr|hrs)$/.test(t),
  when: (t) => /^(kab|vhen)$/.test(t),
  who: (t) => /^(kaun|kon|kaon|vho|vhose|vhom|kis|kiska|kiske|kiski|kisne|kisko|kiskakiska|kiskekiske|kiskokisko|kauncaun|kaunkaun|kiskiska)$/.test(t) || /^kis(ka|ke|ki|ne|ko)?kis/.test(t),
  most: (t) => /^(sabse|sabase|sabsa|most|zyada|jyada|jada)$/.test(t),
  leave: (t) => /^(chuti|chutti|chhuti|chhutti|leave|leaves|holiday|naga)$/.test(t),
  days: (t) => /^(din|dino|dinon|days|day)$/.test(t),
  wage: (t) => /(dihadi|dihari|dahadi|dahadi|mazduri|majduri|vage|rate)/.test(t),
  due: (t) => /^(baki|bacha|baca|dena|due|banta|bakaya|ove|oved|pending)$/.test(t),
  money: (t) => /^(paise|paisa|pese|payment|pagar|salary|tankhva|bhugtan|money|paid)$/.test(t),
  last: (t) => /^(akhri|akhiri|antim|last|latest)$/.test(t),
  work: (t) => /^(kam|karte|karta|labour|mazdur|majdur|vorker|vorkers)$/.test(t),
  total: (t) => /^(total|kul|pura|sara|saara)$/.test(t),
  clauseEnd: (t) => /^(aye|aya|ayi|ae|liya|liye|lia|diye|diya|gaya|gaye|tha|the|hai|hain|do|karo|kiya|kiye|kia)$/.test(t),
};

// Small spoken numbers: "do ghante", "dedh ghanta"
const NUMBER_WORDS = {
  ek: 1, do: 2, tin: 3, char: 4, panch: 5, chhe: 6, che: 6, chah: 6, sat: 7, ath: 8, nau: 9, das: 10,
  one: 1, tvo: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  dedh: 1.5, dhai: 2.5, adha: 0.5,
};
function numberAt(token) {
  const digits = token.raw.replace(/[^\d.]/g, '');
  if (digits) return Number(digits);
  return NUMBER_WORDS[token.n] || 0;
}

const STOP = new Set(['aj', 'kal', 'sab', 'aur', 'ne', 'ko', 'ka', 'ki', 'ke', 'din', 'roz', 'rupaye', 'rupay', 'rs', 'hai', 'tha', 'is', 'se', 'nahi', 'sirf', 'bas', 'adha', 'aya', 'aye', 'ayi', 'liya', 'diye', 'diya', 'hisab', 'kitna', 'kitne', 'log', 'naya', 'nai', 'labour', 'mazdur', 'galti', 'present', 'advance', 'total', 'banta', 'baki', 'dena', 'mahine', 'hafte', 'vale', 'site', 'pe', 'par']);

/* ---------- name matching ---------- */
function distance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

// Returns { id } for a clear match, { options: [ids] } when unsure, or null.
export function matchWorker(token, workers) {
  if (token.length < 3 || STOP.has(token)) return null;
  const names = workers.flatMap((w) => [w.name, ...(w.aliases || [])].map((n) => ({ id: w.id, n: norm(n) })));
  const exact = names.find((x) => x.n === token);
  if (exact) return { id: exact.id };
  if (token.length < 4) return null;
  const close = [...new Set(names.filter((x) => distance(x.n, token) <= 1).map((x) => x.id))];
  if (close.length === 1) return { id: close[0], fuzzy: true };
  if (close.length > 1) return { options: close };
  return null;
}

/* ---------- wage changes ---------- */
// Month names as heard (English and Hindi, after norm()): the number before them is the day.
const MONTH_NAMES = [/^jan/, /^(feb|farv)/, /^mar/, /^(apr|apra)/, /^(may|mai|mei)$/, /^(jun)/, /^(jul)/, /^(aug|agas)/, /^(sep|sitam|sitan)/, /^(oct|aktu|aktub|aktoo)/, /^(nov|navam|navan)/, /^(dec|disam|disan|disem)/];
const monthOf = (t) => MONTH_NAMES.findIndex((re) => re.test(t));

function wageChangeFrom({ tokens, ns, has, found }) {
  if (!has(is.wage) || found.length !== 1) return null;
  if (has(is.howMuch) || has(is.when) || has(is.who)) return null; // that's a question
  const today = todayKey();
  const [y, m, d] = today.split('-').map(Number);
  const pad = (n) => String(n).padStart(2, '0');
  let from = today;
  let dateTokens = new Set();

  ns.forEach((t, i) => {
    const next = ns[i + 1] || '';
    if (/^(kal|tomorrov)$/.test(t) && !has(is.previous)) from = addDays(today, 1);
    if (/^(parso)$/.test(t)) from = addDays(today, 2);
    if (/^(agle|agla|agli|next)$/.test(t) && is.month(next)) from = `${m === 12 ? y + 1 : y}-${pad(m === 12 ? 1 : m + 1)}-01`;
    if (/^(agle|agla|agli|next)$/.test(t) && is.week(next)) {
      const dow = new Date(y, m - 1, d).getDay();
      from = addDays(today, ((8 - dow) % 7) || 7);
    }
    // "1 December", "15 tarikh", "1st Dec"
    const day = Number(tokens[i].raw.replace(/(st|nd|rd|th)$/i, ''));
    if (Number.isInteger(day) && day >= 1 && day <= 31) {
      const month = monthOf(next);
      if (month >= 0 || /^(tarik|tarikh|tarekh|tarik)$/.test(next)) {
        let mm = month >= 0 ? month + 1 : m;
        let yy = y;
        if (month < 0 && day < d) { mm = m === 12 ? 1 : m + 1; if (m === 12) yy++; } // "5 tarikh se" = next 5th
        if (month >= 0 && mm < m) yy++;
        from = `${yy}-${pad(mm)}-${pad(day)}`;
        dateTokens.add(i);
      }
    }
  });

  // the wage: a number that isn't the day of a date
  const wage = tokens.map((t, i) => (dateTokens.has(i) ? 0 : Number(t.raw.replace(/[^\d]/g, '')) || 0)).find((n) => n >= 50 && n <= 100000);
  if (!wage) return null;
  return { type: 'wage_change', workerId: found[0].id, wage, from };
}

/* ---------- main parser ---------- */
export function parse(text, project) {
  const tokens = tokenize(text);
  if (!tokens.length) return { kind: 'unknown' };
  const ns = tokens.map((t) => t.n);
  const has = (test) => ns.some(test);

  // "Nayi labour aayi, Kishan, 600 dihadi" / "New worker Kishan 650 per day"
  // A new person isn't in the register yet, so this is checked before attendance.
  const saysNew = ns.some((t, i) => /^(naya|naye|nayi|nae|nev|jodo|add)$/.test(t)
    || (t === 'nai' && /^(labour|lebar|mazdur|admi|banda|vorker|karigar)$/.test(ns[i + 1] || '')));
  if (saysNew && tokens.some((t) => /\d/.test(t.raw))) {
    const list = parseWorkerList(text, project.workers);
    if (list.length) return { kind: 'ops', ops: list.map((w) => ({ type: 'add_worker', ...w })), ambiguous: [] };
  }
  const date = has(is.yesterday) ? addDays(todayKey(), -1) : todayKey();
  const previous = has(is.previous);
  const period = has(is.month) ? (previous ? 'last_month' : 'month')
    : has(is.week) ? (previous ? 'last_week' : 'week')
    : null;
  const workers = project.workers;

  // names in order of appearance
  const found = [];
  const ambiguous = [];
  tokens.forEach((t, i) => {
    const m = matchWorker(t.n, workers);
    if (m?.id) found.push({ i, id: m.id });
    else if (m?.options) ambiguous.push({ heard: t.raw, options: m.options });
  });
  const firstName = found[0]?.id || null;

  /* wage change: "Ram ki dihadi 1 December se 750", "From next month Ram's wage is 800" */
  const wageChange = wageChangeFrom({ tokens, ns, has, found });
  if (wageChange) return { kind: 'ops', ops: [wageChange], ambiguous };

  /* questions */
  const q = questionFrom({ has, ns, firstName, period, date, tokens });
  if (q) return { kind: 'query', query: q, ambiguous };

  /* operations — split into clauses at verbs, since speech has no commas */
  const clauses = [];
  let cur = [];
  tokens.forEach((t, i) => {
    cur.push(i);
    // "do" can mean "two" ("do ghante"), so it only ends a clause when it isn't a number
    const isNumber = NUMBER_WORDS[t.n] && tokens[i + 1] && is.hours(tokens[i + 1].n);
    if (is.clauseEnd(t.n) && !isNumber) { clauses.push(cur); cur = []; }
  });
  if (cur.length) clauses.push(cur);

  let allPresent = false;
  const absent = new Set(), half = new Set(), present = new Set();
  const money = [];

  for (const idx of clauses) {
    const cn = idx.map((i) => ns[i]);
    const ids = found.filter((f) => idx.includes(f.i)).map((f) => f.id);
    const amount = Number(idx.map((i) => tokens[i].raw.replace(/[^\d]/g, '')).find((d) => d) || 0);
    const cHas = (test) => cn.some(test);

    if (cHas(is.all)) allPresent = true;
    const hoursIdx = idx.find((i) => is.hours(ns[i]));
    if (cHas(is.overtime) || hoursIdx !== undefined) {
      // "Raju ne 2 ghante overtime kiya" — the number just before "ghante", else any number
      const before = hoursIdx !== undefined ? idx.filter((i) => i < hoursIdx).reverse().map((i) => numberAt(tokens[i])).find((n) => n > 0) : 0;
      const hours = before || idx.map((i) => numberAt(tokens[i])).find((n) => n > 0 && n <= 16) || 0;
      if (hours && ids.length) {
        ids.forEach((id) => money.push({ type: 'overtime', workerId: id, hours, date }));
        continue;
      }
    }
    const took = cHas((x) => /^(liye|liya|lie|le|tuk|taken|borroved)$/.test(x)) && !cn.includes('ko');
    if ((cHas(is.advance) || took) && amount && ids.length) {
      money.push({ type: 'advance', workerId: ids[0], amount, date });
    } else if ((cn.includes('ko') || cHas((x) => /^(paid|gave|given|to)$/.test(x))) && cHas(is.pay) && amount && ids.length) {
      money.push({ type: 'payment', workerId: ids[0], amount, date });
    } else if (cHas(is.half)) {
      ids.forEach((id) => half.add(id));
    } else if (cHas(is.not) || cHas(is.only)) {
      // "sirf Mohan nahi aaya" / "Mohan ko chhod ke sab aaye"
      ids.forEach((id) => absent.add(id));
    } else if (cHas(is.arrive)) {
      ids.forEach((id) => present.add(id));
    }
  }

  const ops = [];
  if (allPresent) {
    ops.push({ type: 'all_except', date, absent: [...absent], half: [...half] });
  } else {
    absent.forEach((id) => ops.push({ type: 'set', date, workerId: id, status: 'absent' }));
    half.forEach((id) => ops.push({ type: 'set', date, workerId: id, status: 'half' }));
    present.forEach((id) => ops.push({ type: 'set', date, workerId: id, status: 'present' }));
  }
  ops.push(...money);

  if (!ops.length && !ambiguous.length) {
    const newWorkers = parseWorkerList(text, project.workers);
    if (newWorkers.length && /(naya|nae|nev|add|jodo|jod)/.test(ns.join(' '))) {
      return { kind: 'ops', ops: newWorkers.map((w) => ({ type: 'add_worker', ...w })), ambiguous };
    }
    return { kind: 'unknown' };
  }
  return { kind: 'ops', ops, ambiguous };
}

// "Ramesh 700, Suresh 650, Mohan aur Pappu 600 roz" → [{name, wage}, ...]
export function parseWorkerList(text, existing = []) {
  const skip = /^(aur|and|roz|roj|rozana|rupaye|rupay|rs|din|ka|ki|ke|har|naya|naye|nayi|nae|nai|nev|labour|lebar|mazdur|admi|banda|karigar|aya|aye|ayi|ai|hai|hain|he|add|karo|jodo|vale|vali|per|day|daily|vorker|vorkers|a|an|at|of|is|the|rupes|vage|dihadi|dehadi|diadi|salary|pagar|nam|name|named|uska|iska|uski|iski|usko|came|joined|join|has|from|today|aj|se|ko|lo|le|lena|rakho|rakh|ek|do|tin)$/;
  const out = [];
  let pending = [];
  for (const t of tokenize(text)) {
    const digits = t.raw.replace(/[^\d०-९]/g, '');
    if (digits) {
      const wage = Number(norm(digits));
      pending.forEach((name) => out.push({ name, wage }));
      pending = [];
    } else if (!skip.test(t.n) && t.n.length >= 2) {
      // पप्पू → Pappu, रवी → Ravi (how these names are usually written in English)
      const pretty = DEVANAGARI.test(t.raw) ? transliterateWord(t.raw).replace(/oo$/, 'u').replace(/ee$/, 'i') : t.raw;
      pending.push(pretty.charAt(0).toUpperCase() + pretty.slice(1).toLowerCase());
    }
  }
  const taken = new Set(existing.map((w) => norm(w.name)));
  return out.filter((w) => !taken.has(norm(w.name)));
}

/* ---------- questions (Basic mode) ----------
   Works out WHAT is being asked; answers.js calculates the answer from the data. */
function questionFrom({ has, ns, firstName, period, date, tokens }) {
  const asking = has(is.when) || has(is.who) || has(is.howMuch) || has(is.hisaab) || has(is.most)
    || tokens.some((t) => /\?$/.test(t.raw)) || ns.some((t) => /^(batao|bata|bolo|dikhao|sov|tell)$/.test(t));
  if (!asking) return null;
  const onDay = has(is.today) || has(is.yesterday);
  const worker = firstName;
  // "kitne logon ka overtime hai" with no day or period named → this month, not just today
  const span = (fallback) => (period && !onDay ? { period } : onDay ? { date } : fallback === 'month' ? { period: 'month' } : { date });

  // "Aaj ki haazri batao" → how many came
  if (has(is.attendance) && !worker && !has(is.hisaab)) return { type: 'count', date };

  if (has(is.hisaab)) return { type: 'hisaab', workerId: worker, period: period || 'month' };

  if (has(is.when)) {
    if (has(is.advance)) return { type: 'when_advance', workerId: worker };
    if (has(is.money) || has(is.pay)) return { type: 'when_paid', workerId: worker };
    if (has(is.overtime)) return { type: 'dates_status', status: 'overtime', workerId: worker, period: period || 'month' };
    if (has(is.not) || has(is.leave)) return { type: 'dates_status', status: 'absent', workerId: worker, period: period || 'month' };
    if (has(is.half)) return { type: 'dates_status', status: 'half', workerId: worker, period: period || 'month' };
    return { type: 'last_seen', workerId: worker };
  }

  if (has(is.most)) {
    const metric = has(is.leave) || has(is.not) ? 'absent'
      : has(is.overtime) ? 'overtime'
      : has(is.advance) ? 'advance'
      : has(is.due) ? 'due'
      : has(is.days) || has(is.arrive) || has((t) => /^(kam|kaam|vork|vorked)$/.test(t)) ? 'days'
      : 'due';
    return { type: 'top', metric, period: period || 'month' };
  }

  if (has(is.who) && !worker) {
    const status = has(is.overtime) ? 'overtime'
      : has(is.not) || has(is.leave) ? 'absent'
      : has(is.half) ? 'half'
      : has(is.advance) ? 'advance'
      : has(is.due) ? 'due'
      : 'present';
    // a day ("aaj", "kal") unless a week/month was named
    return { type: 'who', status, ...span(['overtime', 'advance', 'due'].includes(status) ? 'month' : 'day') };
  }

  if (has(is.howMuch) || has(is.who)) {
    if (has(is.overtime) || has(is.hours)) {
      return worker ? { type: 'overtime', workerId: worker, period: period || 'month' }
        : { type: 'who', status: 'overtime', ...span('month') };
    }
    if (has(is.wage)) return { type: 'wage', workerId: worker };
    if (has(is.advance)) {
      return worker ? { type: 'advance', workerId: worker, period: period || 'all' } : { type: 'who', status: 'advance', ...span('month') };
    }
    // "Mohan is hafte kitne din nahi aaya" → the days he was absent
    if (worker && (has(is.not) || has(is.leave))) return { type: 'dates_status', status: 'absent', workerId: worker, period: period || 'month' };
    if (has(is.days) || (worker && has(is.arrive))) {
      if (!worker) return { type: 'count', date };
      return { type: 'days', workerId: worker, period: period || 'month' };
    }
    if (has(is.people) || has(is.work)) {
      return has(is.arrive) || onDay ? { type: 'count', date } : { type: 'team_size' };
    }
    if (has(is.leave) || has(is.not)) {
      return worker ? { type: 'dates_status', status: 'absent', workerId: worker, period: period || 'month' }
        : { type: 'who', status: 'absent', ...(period && !onDay ? { period } : { date }) };
    }
    if (!worker) return { type: 'total_due', period: period || 'week' };
    return { type: 'due', workerId: worker, period: period || 'week' };
  }

  if (has(is.last) && worker) return { type: 'last_seen', workerId: worker };
  return null;
}
