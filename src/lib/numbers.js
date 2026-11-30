// Spoken numbers → digits, for names like "Sector battis" → "Sector 32".
// Speech-to-text in Hinglish often writes numbers as words. Hindi numbers
// 1–100 are irregular, so they are listed (with common spellings).
import { norm } from './rules.js';

const HINDI = [
  '', 'ek', 'do', 'teen|tin', 'chaar|char', 'paanch|panch', 'chhah|chhe|che|chah|chhai', 'saat|sat', 'aath|ath', 'nau|no', 'das|dus',
  'gyarah|gyara|igyarah', 'barah|bara', 'terah|tera', 'chaudah|chauda', 'pandrah|pandra', 'solah|sola', 'satrah|satra', 'atharah|athara|attharah', 'unnis|unnees', 'bees|bis',
  'ikkis|ikkees', 'baais|bais', 'teis|teyis', 'chaubis|chobis|chaubees', 'pachchis|pachis|pachees', 'chhabbis|chabbis', 'sattais|satais', 'atthais|athais', 'untis|unatees|untees', 'tees|tis',
  'ikattis|iktees|ikatis', 'battis|batees|battees', 'taintis|tetis|taintees', 'chautis|chontees|chauntis', 'paintis|pentis|paintees', 'chhattis|chattis|chhattees', 'saintis|sentis', 'adtis|artis|adtees', 'untalis|unchalis', 'chalis|chaalis',
  'iktalis|iktaalis', 'bayalis|bayaalis', 'taintalis|tentalis', 'chavalis|chauvalis|chawalis', 'paintalis|pentalis', 'chhiyalis|chiyalis', 'saintalis|sentalis', 'adtalis|artalis', 'unchas|unanchas', 'pachas|pachaas',
  'ikyavan|ikyawan|ekyavan', 'bavan|baawan|bawan', 'trepan|tirpan', 'chauvan|chauwan', 'pachpan', 'chhappan|chappan', 'sattavan|sattawan', 'atthavan|atthawan', 'unsath|unsaath', 'saath|sath',
  'iksath|iksaath', 'basath|baasath', 'tirsath|tresath', 'chausath|chonsath', 'painsath|pensath', 'chhiyasath|chiyasath', 'sadsath|sarsath', 'adsath|arsath', 'unhattar', 'sattar|sattar',
  'ikhattar|ikattar', 'bahattar|bahattar', 'tihattar', 'chauhattar', 'pachhattar|pachattar', 'chhihattar|chihattar', 'sathattar|satattar', 'athhattar|athattar', 'unasi|unnasi', 'assi|assee',
  'ikyasi', 'bayasi', 'tirasi', 'chaurasi', 'pachasi', 'chhiyasi|chiyasi', 'sattasi', 'atthasi', 'navasi|nawasi', 'nabbe|nabbe',
  'ikyanve|ikyanbe', 'banve|baanve', 'tiranve', 'chauranve', 'pachanve', 'chhiyanve|chiyanve', 'sattanve', 'atthanve', 'ninyanve|ninyaanve', 'sau|so',
];
const ENGLISH_UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const ENGLISH_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

const WORD = new Map();
HINDI.forEach((spellings, n) => spellings && spellings.split('|').forEach((w) => WORD.set(norm(w), n)));
ENGLISH_UNITS.forEach((w, n) => WORD.set(norm(w), n));
const TENS = new Map(Object.entries(ENGLISH_TENS).map(([w, n]) => [norm(w), n]));

// Small words that are also ordinary words ("do", "no", "so", "sat") are only
// treated as numbers right after a label like "Sector", "Block", "Phase", "No."
const RISKY = new Set(['do', 'no', 'so', 'sat', 'ek', 'tin', 'char', 'sath', 'tees', 'bis'].map(norm));
const LABEL = /^(sector|sec|block|phase|plot|tower|gali|ghar|flat|house|road|lane|no|number|site|vard|ward|unit|building|floor|manzil|sekter|sektar|सेक्टर|ब्लॉक|प्लॉट)$/i;

export function numberWordsToDigits(text) {
  const words = text.split(/(\s+)/); // keep the spaces
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (/^\s+$/.test(w) || !w) { out.push(w); continue; }
    const key = norm(w.replace(/[.,]/g, ''));
    const prevWord = out.filter((x) => !/^\s*$/.test(x)).at(-1) || '';
    // English "thirty two"
    if (TENS.has(key)) {
      const nextKey = norm(words[i + 2] || '');
      const unit = WORD.get(nextKey);
      if (unit && unit < 10 && ENGLISH_UNITS.includes((words[i + 2] || '').toLowerCase())) {
        out.push(String(TENS.get(key) + unit));
        i += 2;
      } else out.push(String(TENS.get(key)));
      continue;
    }
    if (WORD.has(key) && (!RISKY.has(key) || LABEL.test(prevWord.replace(/[.,]/g, '')))) {
      out.push(String(WORD.get(key)));
      continue;
    }
    out.push(w);
  }
  return out.join('');
}
