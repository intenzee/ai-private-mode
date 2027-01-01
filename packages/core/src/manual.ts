import { normalize } from './normalize.ts';
import type { Detection } from './types.ts';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
const WORD = '[\\p{L}\\p{M}\\p{N}]';
const wordAt = new RegExp(`^${WORD}|${WORD}$`, 'u');

/**
 * Every occurrence of text the user chose to hide by hand. Ignores case and
 * differences in spacing. A phrase that starts or ends with a letter or digit
 * matches whole words only, so hiding "Ravi" leaves "Ravindra" alone.
 */
export function manualDetections(text: string, phrase: string): Detection[] {
  const wanted = normalize(phrase).text.trim();
  if (!wanted) return [];
  const digits = wanted.replace(/[ \-().+]/g, '');
  const isNumber = /^\d{6,}$/.test(digits);
  const body = isNumber
    ? [...digits].join('[ \\n.()\\-]{0,3}')
    : wanted.split(/\s+/).map(escape).join('\\s+');
  const edge = (ch: string, guard: string) => (isNumber || wordAt.test(ch) ? guard : '');
  const first = [...wanted][0]!;
  const last = [...wanted].at(-1)!;
  const pattern = new RegExp(`${edge(first, `(?<!${WORD})`)}${body}${edge(last, `(?!${WORD})`)}`, 'giu');
  const norm = normalize(text);
  return [...norm.text.matchAll(pattern)].map((m): Detection => {
    const [start, end] = norm.span(m.index, m.index + m[0].length);
    return { type: 'CUSTOM', start, end, value: text.slice(start, end), confidence: 1, source: 'manual' };
  });
}
