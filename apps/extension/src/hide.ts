/** Works out what to hide. No page access here, so it can be tested on its own. */
import {
  createPrivateEngine, manualDetections, PII_TYPES, type Detection, type Engine, type PiiType,
} from '@pm/kit';
import type { Session } from './session.ts';

export type Inspection = { ok: true; detections: Detection[] } | { ok: false; message: string };

/** One line in the review card: a value, however many times it appears. */
export interface Item {
  key: string;
  type: PiiType;
  value: string;
  /** Every spelling of this value in the text. */
  spellings: string[];
  times: number;
  sure: boolean;
  on: boolean;
}

export const PLACEHOLDER = new RegExp(`\\[\\s*(${PII_TYPES.join('|')})\\s*[-–—_ ]?\\s*(\\d{1,4})\\s*\\]`, 'gi');

const compact = (s: string) => s.normalize('NFKC').replace(/[\s-]/g, '').toLowerCase();
const overlaps = (a: Detection, b: Detection) => a.start < b.end && b.start < a.end;
const at = (text: string, type: PiiType, start: number, end: number, source: string): Detection =>
  ({ type, start, end, value: text.slice(start, end), confidence: 1, source });

/** Every place a value appears in a text. Long numbers are found whatever the spacing, even inside longer ones. */
export function occurrences(text: string, value: string, type: PiiType): Detection[] {
  const found = manualDetections(text, value).map((d) => ({ ...d, type }));
  const digits = compact(value);
  if (/^\d{8,}$/.test(digits)) {
    for (const m of text.matchAll(new RegExp([...digits].join('[\\s-]*'), 'g'))) {
      found.push(at(text, type, m.index, m.index + m[0].length, 'extension:number'));
    }
  }
  return settle(text, found);
}

/** Removes overlaps. Nothing that was asked to be hidden is ever left partly showing. */
function settle(text: string, detections: Detection[]): Detection[] {
  const sorted = [...detections].sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Detection[] = [];
  for (const d of sorted) {
    const last = out.at(-1);
    if (!last || d.start >= last.end) { out.push(d); continue; }
    if (d.end <= last.end) continue;
    out[out.length - 1] = at(text, last.type === d.type ? d.type : 'CUSTOM', last.start, d.end, 'extension:joined');
  }
  return out;
}

const DEADLINE = 4000;

export function createInspector(session: Session, engine: Engine = createPrivateEngine()) {
  return async function inspect(text: string): Promise<Inspection> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const late = new Promise<'late'>((r) => { timer = setTimeout(() => r('late'), DEADLINE); });
      const result = await Promise.race([engine.analyze(text), late]);
      if (result === 'late') return { ok: false, message: 'The check took too long.' };
      if (!result.ok) return { ok: false, message: 'Part of the check did not run.' };
      // What was hidden before in this chat is looked for again, even where the checks would miss it.
      const known = session.entries().flatMap((e) => occurrences(text, e.value, e.type));
      const extra = known.filter((k) => !result.detections.some((d) => overlaps(d, k)));
      const own = [...text.matchAll(PLACEHOLDER)].map((m) => at(text, 'CUSTOM', m.index, m.index + m[0].length, ''));
      const detections = [...result.detections, ...settle(text, extra)]
        .filter((d) => !own.some((p) => overlaps(p, d)))
        .sort((a, b) => a.start - b.start);
      return { ok: true, detections };
    } catch {
      return { ok: false, message: 'The check stopped because of an error.' };
    } finally {
      clearTimeout(timer);
    }
  };
}
export type Inspect = ReturnType<typeof createInspector>;

/** Says which values are the same one. */
export type KeyOf = (type: PiiType, value: string) => string;

export function toItems(detections: Detection[], keyOf: KeyOf, previous: Item[] = []): Item[] {
  const items = new Map<string, Item>();
  for (const d of detections) {
    const key = keyOf(d.type, d.value);
    const item = items.get(key);
    if (item) {
      item.times++;
      item.sure ||= d.confidence >= 0.6;
      if (!item.spellings.includes(d.value)) item.spellings.push(d.value);
    } else {
      const on = previous.find((p) => p.key === key)?.on ?? true;
      items.set(key, { key, type: d.type, value: d.value, spellings: [d.value], times: 1, sure: d.confidence >= 0.6, on });
    }
  }
  return [...items.values()];
}

/** The exact pieces to hide: every appearance of every ticked value. */
export function piecesToHide(text: string, detections: Detection[], keyOf: KeyOf, items: Item[]): Detection[] {
  const ticked = items.filter((i) => i.on);
  const keys = new Set(ticked.map((i) => i.key));
  return settle(text, [
    ...detections.filter((d) => keys.has(keyOf(d.type, d.value))),
    ...ticked.flatMap((i) => i.spellings.flatMap((v) => occurrences(text, v, i.type))),
  ]);
}

/** Ticked values that can still be read in a text that should be safe. Must be empty before anything is sent. */
export function stillShowing(text: string, items: Item[]): Item[] {
  const bare = text.replace(PLACEHOLDER, '\u0001');
  return items.filter((i) => i.on && i.spellings.some((v) => occurrences(bare, v, i.type).length > 0));
}
