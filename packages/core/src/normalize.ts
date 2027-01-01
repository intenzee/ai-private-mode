/**
 * Makes odd text easy to match while keeping exact offsets into the original.
 * PDFs and phones add non-breaking spaces, zero-width characters, long dashes,
 * full-width letters and Indian-script digits. Patterns run on `text`; `span`
 * turns a match back into offsets in the original string.
 */
export interface Normalized {
  text: string;
  /** Offsets in the original for a [start, end) range of `text`. The range must not be empty. */
  span(start: number, end: number): [number, number];
}

/** First code of each block of ten digits we read as 0 to 9 (Devanagari first, then other Indian scripts and Arabic). */
const DIGIT_BLOCKS = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0660, 0x06f0];
/** Devanagari letters with a built-in dot, mapped to the plain letter. */
const DOTTED: Record<number, string> = {
  0x0958: 'क', 0x0959: 'ख', 0x095a: 'ग', 0x095b: 'ज', 0x095c: 'ड', 0x095d: 'ढ', 0x095e: 'फ', 0x095f: 'य',
};
const NUKTA = 0x093c;

/** One character out, or '' to drop it. `c` is above 126 or a control character. */
function mapCode(c: number): string | undefined {
  if (c === 0x09 || c === 0xa0 || c === 0x1680 || (c >= 0x2000 && c <= 0x200a) || c === 0x202f || c === 0x205f || c === 0x3000) return ' ';
  if (c === 0x0b || c === 0x0c || c === 0x0d || c === 0x85 || c === 0x2028 || c === 0x2029) return '\n';
  if (c === 0xad || c === 0x034f || c === 0x061c || c === 0x180e || (c >= 0x200b && c <= 0x200f) || (c >= 0x202a && c <= 0x202e)
    || (c >= 0x2060 && c <= 0x206f) || c === 0xfeff || (c >= 0xfe00 && c <= 0xfe0f) || c === NUKTA) return '';
  if ((c >= 0x2010 && c <= 0x2015) || c === 0x2212 || c === 0x2043 || c === 0xfe58 || c === 0xfe63) return '-';
  if (c >= 0xff01 && c <= 0xff5e) return String.fromCharCode(c - 0xfee0);
  if (c === 0x2018 || c === 0x2019 || c === 0x201a || c === 0x201b) return "'";
  if (c >= 0x201c && c <= 0x201f) return '"';
  if (c >= 0x0660 && c <= 0x0d6f) {
    const dotted = DOTTED[c];
    if (dotted) return dotted;
    for (const base of DIGIT_BLOCKS) if (c >= base && c < base + 10) return String.fromCharCode(48 + c - base);
  }
  return undefined;
}

export function normalize(original: string): Normalized {
  // Plain ASCII needs no work, and that is the common case.
  if (!/[^\n\x20-\x7e]/.test(original)) return { text: original, span: (s, e) => [s, e] };
  const starts = new Int32Array(original.length);
  const ends = new Int32Array(original.length);
  let out = '';
  let n = 0;
  for (let i = 0; i < original.length; i++) {
    const c = original.charCodeAt(i);
    let ch: string | undefined;
    if (c === 0x0d && original.charCodeAt(i + 1) === 0x0a) ch = '';
    else if (c < 0x20 || c > 0x7e) ch = mapCode(c);
    if (ch === '') {
      // A dropped dot belongs to the letter before it, so a match must cover it.
      if (c === NUKTA && n > 0) ends[n - 1] = i + 1;
      continue;
    }
    out += ch ?? original[i]!;
    starts[n] = i;
    ends[n] = i + 1;
    n++;
  }
  return { text: out, span: (s, e) => [starts[s]!, ends[e - 1]!] };
}
