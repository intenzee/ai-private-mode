import { findLabels, type Label, type LabelKind } from './labels.ts';
import { normalize, type Normalized } from './normalize.ts';
import type { Detection, Detector, PiiType } from './types.ts';

/** A run of digits, and how it joins the run before it. */
export interface Group {
  start: number;
  end: number;
  /** What separates it from the previous group when both could be one number, else undefined. */
  sep: string | undefined;
}

/** The two sides of an @ sign. */
export interface At { start: number; at: number; domain: string; domainStart: number }

export interface Context {
  /** The label that most likely describes the number. */
  nearest: LabelKind | undefined;
  /** Every label close enough to matter. */
  kinds: LabelKind[];
  /** The nearest label names something harmless, such as an order number. */
  harmless: boolean;
}

const BEFORE = 60;
const AFTER = 30;
const WEAK = new Set<LabelKind>(['HARMLESS_WEAK', 'CODE']);
/** Words that introduce a made-up example. */
const SAMPLE_WORD = /(?<![a-z])(?:formats?|examples?|e\.g|eg|samples?|patterns?|looks? like|such as|dummy|placeholder|jaise|jaisa|udaharan)(?![a-z])|उदाहरण|जैसे|जैसा|नमूना|फॉर्मेट|प्रारूप/i;
/** Sums, only when right beside the number. */
const MATHS_BEFORE = /(?<![a-z])(?:mod|modulo|divided by|multiplied by|divide|multiply|factori[sz]e|factors of|digits of|digit sum of|square root of|cube root of|sqrt|remainder (?:of|when)|multiple of|plus|minus)[ (]{0,2}$/i;
const MATHS_AFTER = /^ ?(?:mod|modulo|squared|cubed|(?:is )?(?:a )?(?:prime|divisible|even or odd)|(?:is )?(?:divided|multiplied) by|(?:divide|multiply) by|by \d{1,4}(?!\d)|(?:ko|में|को) \d{1,6} se (?:divide|multiply|bhag|guna)|ka (?:square|cube|factor))(?![a-z])/i;
/** "HDFC0001234 format ka code", "jaisa" and so on: the value only shows a form. */
const FORM_OF = /^["')]? ?(?:(?:is|ke|ka|इस|के|का) )?(?:format|pattern|type|tarah|फॉर्मेट|प्रारूप|तरह)[ -](?:ka|ki|ke|wala|wale|wali|jaisa|jaise|का|की|के|वाला|वाले|जैसा)(?![a-z])|^["')]? ?(?:jaisa|jaise|jaisi|जैसा|जैसे|जैसी)(?![a-z])/i;
const MINE = /(?<![a-z])(?:my|mera|mere|meri|our|hamara)(?![a-z])|मेरा|मेरे|मेरी/i;
const NO_CONTEXT: Context = { nearest: undefined, kinds: [], harmless: false };
const ID_WORDS = '(?:is|was|hai|h|no|num|number|id|code|ref|of|my|the|our|your|mera|meri|mere|for|with|ka|ki|ke|है|का|की|के|मेरा|मेरी|मेरे|नंबर)';
/** What may stand between a weak label and its number: "order no. is 123". */
const TIGHT_BEFORE = new RegExp(`^[ :#=.()\\-]*(?:${ID_WORDS}[ :#=.()\\-]+){0,3}$`, 'i');
const TIGHT_AFTER = new RegExp(`^[ =\\-(]*(?:${ID_WORDS} +){0,3}$`, 'i');
const SENTENCE_BREAK = /[!?।]|\.\s|\n\s*\n/;
const LIST_JOIN = /^(?:[\s,/&;|+()-]|\b(?:and|or|aur|ya|alternate|alt)\b|और|या)*$/i;
const LINK = /^[ \n.()-]{1,4}$/;

/** Dates, times, UUIDs and long hex strings: digits in them are never an ID of their own. */
const NOT_NUMBERS = new RegExp([
  '(?<![\\w-])[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?![\\w-])',
  '(?<![\\d./-])(?:19|20)\\d\\d([-/.])(?:0?[1-9]|1[0-2])\\1(?:0?[1-9]|[12]\\d|3[01])(?![\\d/-])(?:[T ,]{1,2}\\d{1,2}:\\d{2}(?::\\d{2}(?:\\.\\d{1,9})?)?)?',
  '(?<![\\d./-])(?:0?[1-9]|[12]\\d|3[01])([-/.])(?:0?[1-9]|[12]\\d|3[01])\\2(?:19|20)?\\d\\d(?![\\d/-])(?:[T ,]{1,2}\\d{1,2}:\\d{2}(?::\\d{2})?)?',
  '(?<![\\d:])\\d{1,2}:\\d{2}(?::\\d{2}(?:[.,]\\d{1,9})?)?(?![\\d:])',
].join('|'), 'gi');

export class Scan {
  readonly original: string;
  readonly t: string;
  readonly labels: Label[];
  readonly groups: Group[];
  private ats: At[] | undefined;
  private readonly norm: Normalized;
  private readonly urls: [number, number][];

  constructor(original: string) {
    this.original = original;
    this.norm = normalize(original);
    this.t = this.norm.text;
    this.labels = findLabels(this.t);
    this.urls = [...this.t.matchAll(/(?<![a-z])(?:https?:\/\/|www\.)\S+/gi)].map((m) => [m.index, m.index + m[0].length]);
    this.groups = this.findGroups();
  }

  private findGroups(): Group[] {
    const skip = [...this.t.matchAll(NOT_NUMBERS)].map((m): [number, number] => [m.index, m.index + m[0].length]);
    const out: Group[] = [];
    let k = 0;
    let prevEnd = -1;
    for (const m of this.t.matchAll(/\d+/g)) {
      const start = m.index;
      const end = start + m[0].length;
      while (k < skip.length && skip[k]![1] <= start) k++;
      if (k < skip.length && skip[k]![0] < end) { prevEnd = -1; continue; }
      const gap = prevEnd >= 0 && start - prevEnd <= 4 ? this.t.slice(prevEnd, start) : '';
      out.push({ start, end, sep: LINK.test(gap) ? gap : undefined });
      prevEnd = end;
    }
    return out;
  }

  /**
   * Every "something@something", shared by email and UPI. Reads a limited
   * distance from each @, so that long junk stays cheap.
   */
  handles(): At[] {
    if (this.ats) return this.ats;
    const { t } = this;
    const out: At[] = [];
    for (let at = t.indexOf('@'); at !== -1; at = t.indexOf('@', at + 1)) {
      let start = at;
      while (start > 0 && at - start < 64 && /[A-Za-z0-9._%+'-]/.test(t[start - 1]!)) start--;
      while (start < at && /[.'%-]/.test(t[start]!)) start++;
      if (start === at) continue;
      let domainStart = at + 1;
      // A PDF may break the line right after the @.
      if (t[domainStart] === '\n' && /^\n[a-z0-9-]{1,40}\.(?:com|in|org|net|co)/i.test(t.slice(domainStart, domainStart + 50))) domainStart++;
      const domain = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?/.exec(t.slice(domainStart, domainStart + 253))?.[0];
      if (domain) out.push({ start, at, domain, domainStart });
    }
    return this.ats = out;
  }

  /** Index of the first label that ends after `pos`. */
  private labelAfter(pos: number): number {
    let lo = 0;
    let hi = this.labels.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.labels[mid]!.end <= pos) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  /** What the words around [start, end) say the number is. */
  context(start: number, end: number): Context {
    const { t, labels } = this;
    const next = this.labelAfter(start);
    const kinds: LabelKind[] = [];
    let nearest: LabelKind | undefined;
    for (let i = next - 1; i >= 0 && start - labels[i]!.end <= BEFORE; i--) {
      const l = labels[i]!;
      const between = t.slice(l.end, start);
      if (SENTENCE_BREAK.test(between.replace(/^[.:\s]+/, ''))) break;
      // Another number already took this label, unless the two form a list.
      const used = between.search(/\d{4}/);
      if (used !== -1 && !LIST_JOIN.test(between.slice(used).replace(/[\d.]+/g, ''))) break;
      if (WEAK.has(l.kind) && !TIGHT_BEFORE.test(between)) continue;
      nearest ??= l.kind;
      kinds.push(l.kind);
    }
    if (!kinds.length) {
      for (let i = next; i < labels.length && labels[i]!.start - end <= AFTER; i++) {
        const l = labels[i]!;
        if (l.start < end) continue;
        const between = t.slice(end, l.start);
        if (SENTENCE_BREAK.test(between)) break;
        // "9876543210 account 1234...": the label belongs to the next number.
        if (/^\s*(?:is|hai|no\.?)?\s*[:=#-]?\s*\d{3}/i.test(t.slice(l.end, l.end + 16))) break;
        if (WEAK.has(l.kind) && (!TIGHT_AFTER.test(between) || /^\.? ?\d/.test(t.slice(l.end, l.end + 3)))) continue;
        nearest ??= l.kind;
        kinds.push(l.kind);
      }
    }
    if (!kinds.length) return NO_CONTEXT;
    return { nearest, kinds, harmless: nearest === 'HARMLESS' || nearest === 'HARMLESS_WEAK' || nearest === 'CODE' || nearest === 'PRODUCT' };
  }

  /** True when a label of this kind is right beside the value, with at most small words such as "no. is" between. */
  beside(kind: LabelKind, start: number, end: number): boolean {
    const next = this.labelAfter(start);
    const prev = this.labels[next - 1];
    if (prev && start - prev.end <= BEFORE) {
      const between = this.t.slice(prev.end, start).replace(/\n/g, ' ');
      if (TIGHT_BEFORE.test(between)) return prev.kind === kind;
    }
    const after = this.labels[next];
    return after !== undefined && after.kind === kind && after.start >= end && after.start - end <= AFTER && /^ ?(?:is|hai|है|mera|meri|my|मेरा)\b|^ (?:है|मेरा) /i.test(this.t.slice(end, after.start))
      && TIGHT_AFTER.test(this.t.slice(end, after.start));
  }

  /** True when the same sentence says this is a format or an example. */
  isSample(start: number, end: number): boolean {
    const before = this.t.slice(Math.max(0, start - 45), start).split(/[!?।\n]|(?<!e\.g|eg)\.\s/i).at(-1)!;
    const after = this.t.slice(end, end + 30).split(/[.!?।\n]/)[0]!;
    return SAMPLE_WORD.test(before) || SAMPLE_WORD.test(after);
  }

  /** True when the next words say "of this form" and nobody calls the value their own. */
  isForm(start: number, end: number): boolean {
    return FORM_OF.test(this.t.slice(end, end + 30)) && !this.isMine(start);
  }

  /** True when "my" or "mera" comes shortly before. */
  isMine(start: number): boolean {
    return MINE.test(this.t.slice(Math.max(0, start - 30), start));
  }

  /** True when a label of one of these kinds lies within `reach` characters. */
  near(kinds: readonly LabelKind[], start: number, end: number, reach: number): boolean {
    for (let i = this.labelAfter(start - reach); i < this.labels.length && this.labels[i]!.start <= end + reach; i++) {
      if (kinds.includes(this.labels[i]!.kind)) return true;
    }
    return false;
  }

  /** True when [start, end) holds a label that names something other than a secret, a mail service or a payment app. */
  labelled(start: number, end: number): boolean {
    for (let i = this.labelAfter(start); i < this.labels.length && this.labels[i]!.end <= end; i++) {
      const { kind, start: s } = this.labels[i]!;
      if (s >= start && kind !== 'SECRET' && kind !== 'EMAIL' && kind !== 'UPI') return true;
    }
    return false;
  }

  hasLabelNear(start: number, end: number): boolean {
    const i = this.labelAfter(start - BEFORE - 1);
    return i < this.labels.length && this.labels[i]!.start <= end + AFTER;
  }

  inUrl(pos: number): boolean {
    let lo = 0;
    let hi = this.urls.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.urls[mid]![1] <= pos) lo = mid + 1; else hi = mid;
    }
    return lo < this.urls.length && this.urls[lo]![0] <= pos;
  }

  /** True when the number stands on its own, not inside a word, a code or a comma-grouped amount. */
  standsAlone(start: number, end: number): boolean {
    const { t } = this;
    const before = t.slice(Math.max(0, start - 12), start);
    const after = t.slice(end, end + 8);
    if (/[A-Za-z_]$/.test(before)) {
      // "Mob9876543210": a label may touch the number.
      const l = this.labels[this.labelAfter(start) - 1];
      if (!l || l.end !== start) return false;
    }
    if (/(?:^|\D)\d{1,3},$/.test(before)) return false;
    if (/^,\d{1,3}(?![\d]|[.-]\d)/.test(after)) return false;
    return !/^[A-Za-z_]/.test(after) || /^(?:pe|par|ko|hai|h|ka|ki|ke|se|aur|mera|and|is)(?![A-Za-z])/i.test(after);
  }

  /** True when the number sits in maths, code, a product-like code or an amount. Only matters when no label says otherwise. */
  looksHarmless(start: number, end: number): boolean {
    const before = this.t.slice(Math.max(0, start - 24), start);
    const after = this.t.slice(end, end + 30);
    return MATHS_BEFORE.test(before) || MATHS_AFTER.test(after) || /(?:^|[^\d.])\d{1,3}\.$/.test(before) || /\d\s*[+*×÷=^x]\s*$/i.test(before) || /^(?:\s*[+*×÷=^x%]|\s+\/(?!\s*\d[\d .-]{8})|\s+(?:plus|minus|times|into|divided by|multiplied by))\s*\d/i.test(after)
      || /(?:^|[^A-Za-z])(?:[A-Z]{1,6}|[A-Za-z]*\d[A-Za-z\d]*[A-Za-z][A-Za-z\d]*)[-_/]$/.test(before)
      || /[#$€£₹]\s?$/.test(before) || /^-[A-Z]{1,5}(?![a-z])/.test(after)
      || /\b(?:const|let|var|int|long|return)\s+(?:\w{1,12}\s*=\s*)?$/.test(before)
      || this.isAmount(start, end) || this.inUrl(start);
  }

  isAmount(start: number, end: number): boolean {
    return /(?:₹|\brs\.?|\binr)\s?$/i.test(this.t.slice(Math.max(0, start - 6), start))
      || /^(?:\.\d{1,2}(?!\d))?\s?(?:rupees|rupaye|rupay|(?:rs|inr)(?!\.? ?\d)|lakh|crore|रुपये|रूपये|\/-|%)(?![A-Za-z])/i.test(this.t.slice(end, end + 14))
      || /^\.\d{1,2}(?![\d.-])/.test(this.t.slice(end, end + 5));
  }

  make(type: PiiType, start: number, end: number, confidence: number, source: string): Detection {
    const [s, e] = this.norm.span(start, end);
    return { type, start: s, end: e, value: this.original.slice(s, e), confidence, source };
  }
}

/** Detectors run one after another on the same text, so they share one scan. It is dropped straight after. */
let shared: Scan | undefined;
function scanOf(text: string): Scan {
  if (shared?.original !== text) {
    shared = new Scan(text);
    queueMicrotask(() => { shared = undefined; });
  }
  return shared!;
}

export function scanDetector(id: string, find: (scan: Scan, source: string) => Detection[]): Detector {
  return { id, detect: (text) => best(find(scanOf(text), id)) };
}

/** Keeps the strongest of overlapping guesses from one detector. */
function best(found: Detection[]): Detection[] {
  const kept: Detection[] = [];
  for (const d of found.sort((a, b) => a.start - b.start || b.end - a.end)) {
    const last = kept.at(-1);
    if (!last || d.start >= last.end) { kept.push(d); continue; }
    const contains = last.start <= d.start && last.end >= d.end;
    if (contains ? d.confidence > last.confidence + 0.1 : d.confidence > last.confidence || (d.confidence === last.confidence && d.end - d.start > last.end - last.start)) {
      kept[kept.length - 1] = d;
    }
  }
  return kept;
}
