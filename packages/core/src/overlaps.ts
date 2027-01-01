import { CANONICAL } from './placeholders.ts';
import { PII_TYPES, type Detection } from './types.ts';

/** How much being the longest counts against confidence. 0.4 lets a fairly sure address win over a certain phone number inside it. */
const LENGTH_WEIGHT = 0.4;
const EDGE = /^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu;

/** Spans of placeholders already in the text. They are not private and must pass through unchanged. */
export function placeholderSpans(text: string, mine: (placeholder: string) => boolean = () => true): [number, number][] {
  return [...text.matchAll(CANONICAL)].filter((m) => mine(m[0])).map((m) => [m.index, m.index + m[0].length]);
}

/**
 * Settles overlaps. The best detection keeps its whole span. Whatever a losing
 * detection covered beyond that stays hidden too, as smaller pieces of its own
 * type, so losing never exposes private text. Input order does not matter.
 */
export function resolveOverlaps(text: string, found: readonly Detection[], keep: readonly [number, number][] = []): Detection[] {
  const byStart = [...found].sort((a, b) => a.start - b.start || b.end - a.end);
  const taken = new Uint8Array(text.length);
  for (const [s, e] of keep) taken.fill(1, s, e);
  const out: Detection[] = [];

  const settle = (group: Detection[]): void => {
    const longest = Math.max(...group.map((d) => d.end - d.start));
    const score = new Map(group.map((d) => [d, d.confidence + (LENGTH_WEIGHT * (d.end - d.start)) / longest]));
    group.sort((a, b) => score.get(b)! - score.get(a)! || b.confidence - a.confidence || a.start - b.start || b.end - a.end
      || PII_TYPES.indexOf(a.type) - PII_TYPES.indexOf(b.type) || (a.source < b.source ? -1 : a.source > b.source ? 1 : 0));
    for (const d of group) {
      for (let i = d.start; i < d.end;) {
        if (taken[i]) { i++; continue; }
        let j = i;
        while (j < d.end && !taken[j]) j++;
        if (i === d.start && j === d.end) out.push(d);
        else pushPiece(d, i, j);
        i = j;
      }
      taken.fill(1, d.start, d.end);
    }
  };
  const pushPiece = (d: Detection, i: number, j: number): void => {
    const raw = text.slice(i, j);
    // Every character of a password counts; elsewhere spaces and commas at the edges say nothing.
    const value = d.type === 'PASSWORD' ? raw.trim() : raw.replace(EDGE, '');
    if (!value) return;
    const start = i + raw.indexOf(value);
    out.push({ ...d, start, end: start + value.length, value });
  };

  let group: Detection[] = [];
  let reach = -1;
  for (const d of byStart) {
    if (group.length && d.start >= reach) { settle(group); group = []; }
    group.push(d);
    reach = Math.max(reach, d.end);
  }
  if (group.length) settle(group);
  return out.sort((a, b) => a.start - b.start);
}
