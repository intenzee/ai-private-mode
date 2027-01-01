import { firstNameLevel, guessFromLatin, isBrand, isPlaceOrFirm, isStop, isWordy, surnameLevel, wordKey } from './lexicon.ts';

export type Shape = 'initial' | 'cap' | 'upper' | 'lower' | 'deva';

export interface Token {
  start: number;
  end: number;
  /** Lower case, without a possessive 's. */
  lower: string;
  /** `lower` with spelling variants folded together. */
  key: string;
  shape: Shape;
  /** 2: clearly a given name, 1: also an ordinary word, 0: unknown. */
  first: 0 | 1 | 2;
  last: 0 | 1 | 2;
  stop: boolean;
  /** A company, brand or product. */
  brand: boolean;
  /** An ordinary word when typed in lower case, or in Hindi. */
  wordy: boolean;
  /** Only its Latin spelling is in the lists, so it needs more support. */
  guess: boolean;
  place: boolean;
  /** Inside an email, UPI ID, link, handle or code, so never a name by itself. */
  glued: boolean;
}

const WORD = /[\p{L}\p{M}\u200c\u200d]+(?:['’]\p{L}+)*/gu;
const CHUNK = /[^\s<>,;|()"[\]{}]+/g;
const DEVANAGARI = /[\u0900-\u097f]/;
const UPPER = /^\p{Lu}/u;
const LOWER = /\p{Ll}/u;
const GLUE_BEFORE = /[\d_@#/\\$]/;
const GLUE_AFTER = /[\d_@\\=(]/;

function shapeOf(word: string): Shape {
  if (DEVANAGARI.test(word)) return 'deva';
  if (!UPPER.test(word)) return 'lower';
  if (word.length === 1) return 'initial';
  return LOWER.test(word) ? 'cap' : 'upper';
}

/** One pass over the text, so the cost grows in step with its length. */
export function tokenize(text: string): Token[] {
  const closed: [number, number][] = [];
  for (const m of text.matchAll(CHUNK)) {
    if (m[0].includes('@') || m[0].includes('://')) closed.push([m.index, m.index + m[0].length]);
  }
  const tokens: Token[] = [];
  // Each distinct word is looked up once. Forgotten when this call returns.
  const seen = new Map<string, Pick<Token, 'key' | 'first' | 'last' | 'stop' | 'place' | 'brand' | 'wordy' | 'guess'>>();
  const lookUp = (lower: string) => {
    let known = seen.get(lower);
    if (!known) {
      const key = wordKey(lower);
      const first = firstNameLevel(key);
      const last = surnameLevel(key);
      const stop = isStop(lower);
      const latin = first || last || stop ? { first: false, last: false } : guessFromLatin(lower);
      known = {
        key, stop, place: isPlaceOrFirm(lower), brand: isBrand(key), wordy: isWordy(key),
        first: latin.first ? 1 : first, last: latin.last ? 1 : last, guess: latin.first || latin.last,
      };
      seen.set(lower, known);
    }
    return known;
  };
  let c = 0;
  for (const m of text.matchAll(WORD)) {
    const start = m.index;
    const word = m[0].replace(/['’]s$/i, '');
    const end = start + word.length;
    while (c < closed.length && closed[c]![1] <= start) c++;
    const inClosed = c < closed.length && closed[c]![0] <= start;
    const lower = word.toLowerCase();
    // "S/o" and airline style "VERMA/ANIL" are fine. Paths and "and/or" are not names.
    const slashBefore = text[start - 1] === '/' && !/[sdwc]/i.test(text[start - 2] ?? '')
      && !(shapeOf(word) === 'upper' && /\p{Lu}/u.test(text[start - 2] ?? ''));
    const shape = shapeOf(word);
    const known = lookUp(lower);
    tokens.push({
      ...known, start, end, lower, shape,
      // "S" and "T" are noise words in running text but initials beside a name.
      stop: shape === 'initial' ? (/[AI]/.test(word) && text[end] !== '.') || text[end] === '/' : known.stop,
      glued: inClosed || slashBefore
        || (text[start - 1] !== '/' && GLUE_BEFORE.test(text[start - 1] ?? ' '))
        || GLUE_AFTER.test(text[m.index + m[0].length] ?? ' '),
    });
  }
  // A stop word that is also a name counts as the name beside a clear one: "Diya Mehta", "Tapan Kar lives alone".
  const cased = (t: Token | undefined): boolean => t !== undefined && (t.shape === 'cap' || t.shape === 'upper') && !t.glued;
  tokens.forEach((t, i) => {
    if (!t.stop || !cased(t)) return;
    const next = tokens[i + 1];
    const prev = tokens[i - 1];
    const beforeName = cased(next) && !next!.stop && text.slice(t.end, next!.start) === ' ';
    const afterName = cased(prev) && !prev!.stop && text.slice(prev!.end, t.start) === ' ' && !beforeName;
    if ((t.first > 0 && beforeName && (next!.last === 2 || next!.first === 2 || (next!.first > 0 && next!.last > 0))) || (t.last === 2 && afterName && prev!.first > 0 && !cased(next))) t.stop = t.place = false;
  });
  return tokens;
}
