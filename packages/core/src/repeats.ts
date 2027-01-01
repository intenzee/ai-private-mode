import type { Detection } from './types.ts';

const WORD = /[\p{L}\p{M}\p{N}]+/gu;
const IS_WORD = /[\p{L}\p{M}\p{N}]/u;
const MIN_LENGTH = 4;

/**
 * Finds other exact copies of values already found. A password is often named
 * once ("my password is X") and then repeated without that hint.
 */
export function repeatedValues(text: string, found: readonly Detection[]): Detection[] {
  const byFirstWord = new Map<string, { at: number; from: Detection }[]>();
  const seen = new Set<string>();
  const known = new Set(found.map((d) => d.start));
  for (const d of found) {
    if (d.value.length < MIN_LENGTH || seen.has(d.value)) continue;
    seen.add(d.value);
    WORD.lastIndex = 0;
    const first = WORD.exec(d.value);
    if (!first) continue;
    const list = byFirstWord.get(first[0]) ?? [];
    list.push({ at: first.index, from: d });
    byFirstWord.set(first[0], list);
  }
  const out: Detection[] = [];
  if (!byFirstWord.size) return out;
  for (const w of text.matchAll(WORD)) {
    for (const { at, from } of byFirstWord.get(w[0]) ?? []) {
      const start = w.index - at;
      const end = start + from.value.length;
      if (start < 0 || known.has(start) || !text.startsWith(from.value, start)) continue;
      if (IS_WORD.test(from.value.at(-1)!) && IS_WORD.test(text[end] ?? '')) continue;
      out.push({ ...from, start, end, source: `${from.source}+repeat` });
    }
  }
  return out;
}
