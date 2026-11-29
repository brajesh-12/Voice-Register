// Basic-mode parser: turns a Hinglish sentence into register operations
// without any API key. Handles romanised text and Devanagari (Chrome's hi-IN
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
      if (next === '्') { i++; continue; }
      if (next === '़') { i++; }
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
    .split(/[\s,.;!?।]+/)
    .filter(Boolean)
    .map((raw) => ({ raw, n: norm(raw) }));
}

/* ---------- keyword tests (on normalised tokens) ---------- */
const is = {
  arrive: (t) => /^(aye|aya|ayi|ae|ai|aa|present|hazir)$/.test(t),
  not: (t) => /^(nahi|nahin|nai|nhi|na)$/.test(t),
  only: (t) => /^(sirf|sirph|bas|except|chod|chhod|chodke|chhodke|siva|sivay)$/.test(t),
  all: (t) => /^(sab|sabi|sabhi|sare|all|everyone)$/.test(t),
  half: (t) => /^(adha|adhe|adh|half)$/.test(t),
  advance: (t) => /(advan|edvan|edavan|udhar)/.test(t),
  pay: (t) => /^(diye|diya|dia|de|payment|paid|bhugtan)$/.test(t),
  hisaab: (t) => /^(hisab|hisaba|hisabh|statement)$/.test(t),
  howMuch: (t) => /^(kitna|kitne|kitni|kitana|kitane)$/.test(t),
  people: (t) => /^(log|logo|logon|people)$/.test(t),
  week: (t) => /(hafte|hafta|hapte|week)/.test(t),
  month: (t) => /(mahine|mahina|month)/.test(t),
  yesterday: (t) => t === 'kal' || t === 'yesterday',
  clauseEnd: (t) => /^(aye|aya|ayi|ae|liya|liye|lia|diye|diya|gaya|gaye|tha|the|hai|hain|do|karo)$/.test(t),
};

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

/* ---------- main parser ---------- */
export function parse(text, project) {
  const tokens = tokenize(text);
  if (!tokens.length) return { kind: 'unknown' };
  const ns = tokens.map((t) => t.n);
  const has = (test) => ns.some(test);
  const date = has(is.yesterday) ? addDays(todayKey(), -1) : todayKey();
  const period = has(is.month) ? 'month' : has(is.week) ? 'week' : null;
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

  /* questions */
  if (has(is.hisaab)) {
    return { kind: 'query', query: { type: 'hisaab', workerId: firstName, period: period || 'month' }, ambiguous };
  }
  if (has(is.howMuch) && has(is.people)) {
    return { kind: 'query', query: { type: 'count', date }, ambiguous };
  }
  if (has(is.howMuch) && has(is.advance)) {
    return { kind: 'query', query: { type: 'advance', workerId: firstName, period: period || 'all' }, ambiguous };
  }
  if (has(is.howMuch)) {
    return { kind: 'query', query: { type: 'due', workerId: firstName, period: period || 'week' }, ambiguous };
  }

  /* operations — split into clauses at verbs, since speech has no commas */
  const clauses = [];
  let cur = [];
  tokens.forEach((t, i) => {
    cur.push(i);
    if (is.clauseEnd(t.n)) { clauses.push(cur); cur = []; }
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
    if (cHas(is.advance) && amount && ids.length) {
      money.push({ type: 'advance', workerId: ids[0], amount, date });
    } else if (cn.includes('ko') && cHas(is.pay) && amount && ids.length) {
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
    if (newWorkers.length && /(naya|nae|new|add|jodo|jod)/.test(ns.join(' '))) {
      return { kind: 'ops', ops: newWorkers.map((w) => ({ type: 'add_worker', ...w })), ambiguous };
    }
    return { kind: 'unknown' };
  }
  return { kind: 'ops', ops, ambiguous };
}

// "Ramesh 700, Suresh 650, Mohan aur Pappu 600 roz" → [{name, wage}, ...]
export function parseWorkerList(text, existing = []) {
  const skip = /^(aur|and|roz|rupaye|rupay|rs|din|ka|ki|ke|har|naya|nae|new|labour|mazdur|aya|hai|add|karo|jodo|vale|per|day|daily)$/;
  const out = [];
  let pending = [];
  for (const t of tokenize(text)) {
    const digits = t.raw.replace(/[^\d०-९]/g, '');
    if (digits) {
      const wage = Number(norm(digits));
      pending.forEach((name) => out.push({ name, wage }));
      pending = [];
    } else if (!skip.test(t.n) && t.n.length >= 2) {
      const pretty = DEVANAGARI.test(t.raw) ? transliterateWord(t.raw) : t.raw;
      pending.push(pretty.charAt(0).toUpperCase() + pretty.slice(1).toLowerCase());
    }
  }
  const taken = new Set(existing.map((w) => norm(w.name)));
  return out.filter((w) => !taken.has(norm(w.name)));
}
