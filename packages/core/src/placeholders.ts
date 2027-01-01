import { normalize } from './normalize.ts';
import { PII_TYPES, type PiiType } from './types.ts';

/** Other spellings an AI may use, mostly when it answers in Hindi. Dots under letters are already removed. */
const ALIASES: Record<string, PiiType> = {
  AADHAR: 'AADHAAR', ADHAAR: 'AADHAAR', ADHAR: 'AADHAAR', 'आधार': 'AADHAAR', 'पैन': 'PAN', 'फोन': 'PHONE', 'कार्ड': 'CARD',
  'यूपीआई': 'UPI', 'ईमेल': 'EMAIL', 'आईएफएससी': 'IFSC', 'खाता': 'ACCOUNT', 'पासवर्ड': 'PASSWORD', 'ओटीपी': 'OTP',
  'नाम': 'NAME', 'पता': 'ADDRESS',
};
const WORDS = new Map<string, PiiType>([...PII_TYPES.map((t): [string, PiiType] => [t, t]), ...Object.entries(ALIASES)]);
const TYPE = [...WORDS.keys()].sort((a, b) => b.length - a.length).join('|');

/** Exactly what we write ourselves, such as [PAN-1]. */
export const CANONICAL = new RegExp(`\\[(${PII_TYPES.join('|')})-([1-9]\\d{0,5})\\]`, 'g');

/** Not ordinary words, so lower case without brackets ("pan-1") is still clearly ours. */
const DISTINCT = new Set<PiiType>(['AADHAAR', 'PAN', 'UPI', 'IFSC', 'OTP']);
const PAIRS: Record<string, string> = { '[': ']', '{': '}', '<': '>', '【': '】', '〔': '〕', '⟦': '⟧', '「': '」' };
const CORE = new RegExp(`(?<![A-Za-z])(${TYPE})([ \\n]{0,2}(?:\\\\?[-_:#])?[ \\n]{0,2})(\\d{1,6})(?!\\d)`, 'gi');
const WORD_BEFORE = /(?:[\p{L}\p{M}\p{N}]|[\p{L}\p{N}][-_@.]|\p{L}\/)$/u;
const WORD_AFTER = /^(?:[\p{L}\p{M}\p{N}]|[-_@.][\p{L}\p{N}])/u;

export interface PlaceholderMatch {
  start: number;
  end: number;
  placeholder: string;
  /** False for something that could be ordinary text, such as "[Name 1]": restore it if we know it, but do not report it. */
  distinctive: boolean;
}

/**
 * Finds our placeholders in text that an AI may have changed: case, spaces,
 * missing or different brackets, Markdown escapes, other dashes, other digits.
 */
export function findPlaceholders(original: string): PlaceholderMatch[] {
  const norm = normalize(original);
  const t = norm.text;
  const out: PlaceholderMatch[] = [];
  let from = 0;
  for (const m of t.matchAll(CORE)) {
    let s = m.index;
    let e = s + m[0].length;
    if (s < from) continue;
    const word = m[1]!;
    const upper = word.toUpperCase();
    const type = WORDS.get(upper);
    const num = Number(m[3]);
    if (!type || num < 1) continue;
    const sep = m[2]!;
    const joined = /^\\?[-_]$/.test(sep);
    const shouting = word === upper && /^[A-Z]/.test(word);

    let o = s - 1;
    while (o >= 0 && s - o <= 3 && /\s/.test(t[o]!)) o--;
    let c = e;
    while (c < t.length && c - e < 3 && /\s/.test(t[c]!)) c++;
    const closeEscaped = t[c] === '\\' && t[c + 1] === ']';
    if (closeEscaped) c++;
    const open = o >= from ? t[o]! : '';
    const close = t[c] ?? '';
    const paired = PAIRS[open] !== undefined && PAIRS[open] === close;
    const square = paired && open !== '{' && open !== '<';

    // Without brackets, it must look exactly like ours and stand alone.
    const bare = joined && (shouting || (!sep.endsWith('_') && DISTINCT.has(type)))
      && !WORD_BEFORE.test(t.slice(Math.max(0, s - 3), s)) && !WORD_AFTER.test(t.slice(e, e + 3));
    if (!square && !bare) continue;

    if (paired) {
      // Drop Markdown escapes only as a pair: a single backslash may be the user's own.
      s = closeEscaped && t[o - 1] === '\\' && o - 1 >= from ? o - 1 : o;
      e = c + 1;
      if (closeEscaped && s === o) { s = m.index; e = s + m[0].length; }
    } else if (open === '[' && o === s - 1 && !/^[^\n]{0,80}?\]/.test(t.slice(e, e + 82))) {
      s = o;
    } else if (close === ']' && c === e && !/\[[^\]\n]*$/.test(t.slice(Math.max(0, s - 80), s))) {
      e = c + 1;
    }
    const [a, b] = norm.span(s, e);
    out.push({ start: a, end: b, placeholder: `[${type}-${num}]`, distinctive: joined || shouting });
    from = e;
  }
  return out;
}

