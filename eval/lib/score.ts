import { PII_TYPES, type Detection, type PiiType } from '../../packages/core/src/types.ts';
import type { Example, Lang, Span } from './format.ts';

/** A share with its Wilson 95% interval. `value` is null when there is nothing to count. */
export interface Rate { hits: number; total: number; value: number | null; low: number; high: number }

export function wilson(hits: number, total: number): Rate {
  if (total === 0) return { hits, total, value: null, low: 0, high: 1 };
  const z = 1.959964;
  const p = hits / total;
  const z2 = (z * z) / total;
  const mid = p + z2 / 2;
  const half = z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total));
  return {
    hits, total, value: p,
    low: Math.max(0, (mid - half) / (1 + z2)),
    high: Math.min(1, (mid + half) / (1 + z2)),
  };
}

export type Outcome = 'hidden' | 'partly' | 'missed';

const overlap = (a: Span, b: Span): number => Math.min(a.end, b.end) - Math.max(a.start, b.start);
const touches = (a: Span, b: Span): boolean => overlap(a, b) > 0;

/** `hidden`: every non-space character is covered, whichever types cover it. */
export function outcomeOf(text: string, label: Span, detections: Span[]): Outcome {
  let covered = 0;
  let needed = 0;
  for (let i = label.start; i < label.end; i++) {
    if (/\s/.test(text[i]!)) continue;
    needed++;
    if (detections.some((d) => d.start <= i && i < d.end)) covered++;
  }
  if (covered === 0) return 'missed';
  return covered === needed ? 'hidden' : 'partly';
}

/** `hidden`, and the detection covering most of it has the label's own type. */
export function hasRightType(label: Span & { type: PiiType }, detections: Detection[]): boolean {
  const main = detections.filter((d) => touches(d, label)).sort((a, b) => overlap(b, label) - overlap(a, label))[0];
  return main?.type === label.type;
}

export interface TypeScore {
  labelled: number;
  hidden: number;
  partly: number;
  missed: number;
  /** Hidden, and called the right thing. */
  rightType: number;
  recall: Rate;
  /** Detections of this type that touch no label of any type. */
  wrongFlags: number;
  /** Of the detections of this type, the share that touch a label of any type. */
  precision: Rate;
}

export interface Score {
  messages: number;
  types: Partial<Record<PiiType, TypeScore>>;
  all: TypeScore;
  /** Hidden share of labels, by language. */
  languages: Partial<Record<Lang, Rate>>;
  /** Harmless messages with at least one wrong flag. */
  harmlessFlagged: Rate;
  /** Messages with private details where every one of them was fully hidden. */
  fullyProtected: Rate;
  /** Non-space characters outside every label that were hidden anyway. */
  extraHidden: Rate;
  /** Messages where the engine said it could not finish. Counted with whatever it did find. */
  failed: number;
}

export interface Miss { id: string; type: PiiType; outcome: Outcome; value: string; got: string[] }
export interface WrongFlag { id: string; type: PiiType; value: string; source: string }

export interface Scored { example: Example; detections: Detection[]; failed?: boolean }

interface Tally { labelled: number; hidden: number; partly: number; rightType: number; flags: number; wrong: number }
const empty = (): Tally => ({ labelled: 0, hidden: 0, partly: 0, rightType: 0, flags: 0, wrong: 0 });

const finish = (t: Tally): TypeScore => ({
  labelled: t.labelled,
  hidden: t.hidden,
  partly: t.partly,
  missed: t.labelled - t.hidden - t.partly,
  rightType: t.rightType,
  recall: wilson(t.hidden, t.labelled),
  wrongFlags: t.wrong,
  precision: wilson(t.flags - t.wrong, t.flags),
});

export function score(results: Scored[]): { score: Score; misses: Miss[]; wrongFlags: WrongFlag[] } {
  const tallies = new Map<PiiType, Tally>();
  const total = empty();
  const languages = new Map<Lang, { hidden: number; labelled: number }>();
  const misses: Miss[] = [];
  const wrongFlags: WrongFlag[] = [];
  let harmless = 0, harmlessFlagged = 0, withLabels = 0, fullyProtected = 0, failed = 0;
  let outside = 0, outsideHidden = 0;
  const bump = (type: PiiType, change: (t: Tally) => void): void => {
    if (!tallies.has(type)) tallies.set(type, empty());
    change(tallies.get(type)!);
    change(total);
  };

  for (const { example, detections, failed: didFail } of results) {
    const { text, labels, ignore } = example;
    if (didFail) failed++;
    let allHidden = true;

    for (const label of labels) {
      const outcome = outcomeOf(text, label, detections);
      const rightType = outcome === 'hidden' && hasRightType(label, detections);
      bump(label.type, (t) => {
        t.labelled++;
        if (outcome === 'hidden') t.hidden++;
        if (outcome === 'partly') t.partly++;
        if (rightType) t.rightType++;
      });
      const lang = languages.get(example.lang) ?? { hidden: 0, labelled: 0 };
      lang.labelled++;
      if (outcome === 'hidden') lang.hidden++;
      languages.set(example.lang, lang);
      if (outcome !== 'hidden') {
        allHidden = false;
        misses.push({
          id: example.id, type: label.type, outcome, value: label.value,
          got: detections.filter((d) => touches(d, label)).map((d) => `${d.type}:${d.value}`),
        });
      }
    }

    let flagged = false;
    for (const d of detections) {
      const isRight = labels.some((l) => touches(d, l));
      if (!isRight && ignore.some((s) => touches(d, s))) continue;
      bump(d.type, (t) => { t.flags++; if (!isRight) t.wrong++; });
      if (!isRight) {
        flagged = true;
        wrongFlags.push({ id: example.id, type: d.type, value: d.value, source: d.source });
      }
    }

    if (labels.length === 0) {
      harmless++;
      if (flagged) harmlessFlagged++;
    } else {
      withLabels++;
      if (allHidden) fullyProtected++;
    }

    const inside = (spans: Span[], i: number): boolean => spans.some((s) => s.start <= i && i < s.end);
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i]!) || inside(labels, i) || inside(ignore, i)) continue;
      outside++;
      if (inside(detections, i)) outsideHidden++;
    }
  }

  const types: Score['types'] = {};
  for (const type of PII_TYPES) {
    const t = tallies.get(type);
    if (t) types[type] = finish(t);
  }
  return {
    score: {
      messages: results.length,
      types,
      all: finish(total),
      languages: Object.fromEntries([...languages].map(([k, v]) => [k, wilson(v.hidden, v.labelled)])),
      harmlessFlagged: wilson(harmlessFlagged, harmless),
      fullyProtected: wilson(fullyProtected, withLabels),
      extraHidden: wilson(outsideHidden, outside),
      failed,
    },
    misses,
    wrongFlags,
  };
}
