/**
 * Turns the hand-written messages in `src/` into `dev.jsonl` and `heldout.jsonl`.
 *
 *   node eval/data/build.ts
 *
 * Source format: `### language | kind` starts a message, everything up to the next one is its text.
 *   {{TYPE|value}}    a private detail
 *   {{TYPE!|value}}   a private detail the writer mistyped, so its checksum or shape is wrong
 *   {{~|value}}       ignored: neither a miss nor a wrong flag, whatever the detectors do
 * A `?` at the end of an AADHAAR or CARD value is replaced with the correct check digit.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PII_TYPES, type PiiType } from '../../packages/core/src/types.ts';
import type { Example, Label, Lang, Split } from '../lib/format.ts';

const DEVANAGARI_ZERO = 0x0966;
const TITLE = /^(?:Mrs?\.?|Ms\.?|Dr\.?|Prof\.?|Shri|Smt\.?|Late|Nurse|श्रीमती|श्री|डॉ\.?)\s+/u;

/** Digits only, with Devanagari digits turned into 0-9. */
export function digitsOf(value: string): string {
  return value
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - DEVANAGARI_ZERO))
    .replace(/\D/g, '');
}

const D5 = (a: number, b: number): number => {
  // Multiplication in the dihedral group of order 10, which Verhoeff uses.
  if (a < 5) return b < 5 ? (a + b) % 5 : 5 + ((a + b) % 5);
  return b < 5 ? 5 + ((a - b + 5) % 5) : (a - b + 5) % 5;
};
const PERM = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4]];
for (let i = 2; i < 8; i++) PERM.push(PERM[i - 1]!.map((_, n) => PERM[1]![PERM[i - 1]![n]!]!));

export function verhoeffOk(digits: string): boolean {
  let c = 0;
  [...digits].reverse().forEach((d, i) => { c = D5(c, PERM[i % 8]![Number(d)]!); });
  return c === 0;
}

export function luhnOk(digits: string): boolean {
  let sum = 0;
  [...digits].reverse().forEach((d, i) => {
    const n = Number(d) * (i % 2 === 1 ? 2 : 1);
    sum += n > 9 ? n - 9 : n;
  });
  return sum % 10 === 0;
}

function fillCheckDigit(type: PiiType, value: string): string {
  if (!value.endsWith('?')) return value;
  const ok = type === 'AADHAAR' ? verhoeffOk : type === 'CARD' ? luhnOk : undefined;
  if (!ok) throw new Error(`"?" only works for AADHAAR and CARD: ${value}`);
  const body = value.slice(0, -1);
  for (let d = 0; d < 10; d++) {
    if (ok(digitsOf(body) + d)) {
      return body + (/[०-९]/.test(body) ? String.fromCharCode(DEVANAGARI_ZERO + d) : d);
    }
  }
  throw new Error(`no check digit fits ${value}`);
}

export function parseSource(source: string, split: Split, prefix: string): Example[] {
  return source.split(/^### /m).slice(1).map((block, i) => {
    const newline = block.indexOf('\n');
    const [lang, kind] = block.slice(0, newline).split('|').map((s) => s.trim());
    const body = block.slice(newline + 1).trim();
    let text = '';
    let last = 0;
    const labels: Label[] = [];
    const ignore: Example['ignore'] = [];
    for (const m of body.matchAll(/\{\{(~|[A-Z]+)(!?)\|([^{}]+)\}\}/g)) {
      text += body.slice(last, m.index);
      last = m.index + m[0].length;
      let value = m[3]!;
      if (m[1] === '~') {
        ignore.push({ start: text.length, end: text.length + value.length });
        text += value;
        continue;
      }
      const type = m[1] as PiiType;
      if (!PII_TYPES.includes(type) || type === 'CUSTOM') throw new Error(`unknown type ${type}`);
      value = fillCheckDigit(type, value);
      // A title is not private, so it stays outside the label.
      const title = type === 'NAME' ? TITLE.exec(value)?.[0] ?? '' : '';
      text += title;
      value = value.slice(title.length);
      labels.push({
        type, start: text.length, end: text.length + value.length, value,
        ...(m[2] ? { invalid: true } : {}),
      });
      text += value;
    }
    text += body.slice(last);
    if (text.includes('{{') || text.includes('}}')) throw new Error(`broken tag in ${prefix}-${i + 1}`);
    const id = `${prefix}-${String(i + 1).padStart(3, '0')}`;
    return { id, split, lang: lang as Lang, kind: kind ?? '', text, labels, ignore };
  });
}

export function buildSplit(split: Split): Example[] {
  return (['en', 'hien', 'hi'] as const).flatMap((part) => {
    const source = readFileSync(new URL(`./src/${split}-${part}.txt`, import.meta.url), 'utf8');
    return parseSource(source, split, `${split}-${part}`);
  });
}

export const toJsonl = (examples: Example[]): string =>
  examples.map((e) => JSON.stringify(e)).join('\n') + '\n';

if (import.meta.main) {
  for (const split of ['dev', 'heldout'] as const) {
    const examples = buildSplit(split);
    writeFileSync(new URL(`./${split}.jsonl`, import.meta.url), toJsonl(examples));
    const counts: Record<string, number> = {};
    for (const e of examples) for (const l of e.labels) counts[l.type] = (counts[l.type] ?? 0) + 1;
    const harmless = examples.filter((e) => e.labels.length === 0).length;
    const langs: Record<string, number> = {};
    for (const e of examples) langs[e.lang] = (langs[e.lang] ?? 0) + 1;
    console.log(split, examples.length, 'messages,', harmless, 'harmless,',
      Object.entries(langs).map(([k, v]) => `${k} ${v}`).join(', '));
    console.log(' ', PII_TYPES.filter((t) => t !== 'CUSTOM').map((t) => `${t} ${counts[t] ?? 0}`).join(', '));
  }
}
