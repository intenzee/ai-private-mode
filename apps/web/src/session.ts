/**
 * One chat: the text being checked, what is hidden in it, and the placeholder map.
 * Holds real private values, so it lives in memory only and has no way to save itself.
 */
import {
  createVault, manualDetections,
  type Detection, type Engine, type PiiType, type ProtectResult, type RestoreResult,
} from '@pm/kit';

/** Below this, the list says "Please check". */
export const SURE = 0.75;
const CHECK_TIMEOUT_MS = 20_000;

export interface FoundItem {
  /** The placeholder, which is also what identifies the same value across messages. */
  id: string;
  type: PiiType;
  value: string;
  count: number;
  hidden: boolean;
  unsure: boolean;
}

export interface OriginalPiece { text: string; id?: string; hidden?: boolean; unsure?: boolean }

/**
 * Joins what was found with what the user hid by hand, without overlaps.
 * Found items win; whatever sticks out of them is still hidden, as its own piece.
 */
export function combine(text: string, found: Detection[], manual: Detection[]): Detection[] {
  const out = [...found];
  for (const m of manual) {
    let parts: [number, number][] = [[m.start, m.end]];
    for (const d of out) {
      parts = parts.flatMap(([s, e]): [number, number][] => {
        if (d.end <= s || d.start >= e) return [[s, e]];
        const left: [number, number][] = [];
        if (s < d.start) left.push([s, d.start]);
        if (d.end < e) left.push([d.end, e]);
        return left;
      });
    }
    for (const [s, e] of parts) {
      const raw = text.slice(s, e);
      const value = raw.trim();
      if (!value) continue;
      const start = s + raw.indexOf(value);
      out.push({ ...m, start, end: start + value.length, value });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Widens a selection to whole words, so that no half word is left showing. Keeps Hindi vowel signs attached. */
export function wholeWords(text: string, start: number, end: number): string {
  const word = /[\p{L}\p{M}\p{N}]/u;
  while (start < end && /\s/.test(text[start]!)) start++;
  while (end > start && /\s/.test(text[end - 1]!)) end--;
  if (start === end) return '';
  if (word.test(text[start]!)) while (start > 0 && word.test(text[start - 1]!)) start--;
  if (word.test(text[end - 1]!)) while (end < text.length && word.test(text[end]!)) end++;
  return text.slice(start, end);
}

function inTime<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('timeout')), CHECK_TIMEOUT_MS); });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

export function createSession(engine: Engine) {
  const vault = createVault();
  let checked: { text: string; found: Detection[] } | null = null;
  let turn = 0;
  const shown = new Set<string>();
  let phrases: string[] = [];

  /** Long statements have thousands of items, so work out each label and each split only once. */
  const ids = new WeakMap<Detection, string>();
  let lastSplit: { hide: Detection[]; leave: Detection[] } | null = null;
  const idOf = (d: Detection) => {
    let id = ids.get(d);
    if (!id) ids.set(d, id = vault.placeholderFor(d.type, d.value));
    return id;
  };
  const isHidden = (d: Detection) => !shown.has(idOf(d));
  const allManual = (text: string) => phrases.flatMap((p) => manualDetections(text, p));

  /** What gets replaced, and what was found but left visible by the user. */
  function split(): { hide: Detection[]; leave: Detection[] } {
    if (!checked) return { hide: [], leave: [] };
    return (lastSplit ??= workOutSplit(checked));
  }
  function workOutSplit({ text, found }: { text: string; found: Detection[] }) {
    const manual = allManual(text);
    const hide = combine(text, found.filter(isHidden), manual.filter(isHidden));
    const leave: Detection[] = [];
    for (const d of [...found, ...manual]) {
      const meets = (h: Detection) => d.start < h.end && h.start < d.end;
      if (!isHidden(d) && !hide.some(meets) && !leave.some(meets)) leave.push(d);
    }
    return { hide, leave };
  }

  return {
    /** Returns false if the text was not fully checked. Nothing is offered as safe in that case. */
    async check(text: string): Promise<'ok' | 'failed' | 'replaced'> {
      checked = null;
      const mine = ++turn;
      let ok = false;
      let found: Detection[] = [];
      try {
        const result = await inTime(engine.analyze(text));
        ok = result.ok === true;
        found = result.detections;
        // A wrong position would leave private text showing, so treat it as a failed check.
        if (found.some((d) => d.start >= d.end || text.slice(d.start, d.end) !== d.value)) ok = false;
      } catch {
        ok = false;
      }
      if (mine !== turn) return 'replaced';
      if (!ok) return 'failed';
      try {
        // Lets the vault see labels the user typed, such as "[PHONE-1]", before it gives out new ones.
        vault.protect(text, []);
        checked = { text, found };
        lastSplit = null;
        vault.protect(text, split().hide);
        return 'ok';
      } catch {
        checked = null;
        return 'failed';
      }
    },
    /** The text changed, so the last result no longer counts. */
    invalidate() { turn++; checked = null; },
    get isChecked() { return checked !== null; },
    get knows() { return vault.entries().length; },

    items(): FoundItem[] {
      const { hide, leave } = split();
      const byId = new Map<string, FoundItem>();
      for (const d of [...hide, ...leave].sort((a, b) => a.start - b.start)) {
        const id = idOf(d);
        const item = byId.get(id);
        if (item) {
          item.count++;
          item.unsure ||= d.confidence < SURE;
        } else {
          byId.set(id, { id, type: d.type, value: d.value, count: 1, hidden: isHidden(d), unsure: d.confidence < SURE });
        }
      }
      return [...byId.values()];
    },
    setHidden(id: string, hidden: boolean) { lastSplit = null; if (hidden) shown.delete(id); else shown.add(id); },

    /** Hides every place where this text appears. */
    hidePhrase(phrase: string): 'missing' | 'already' | 'hidden' {
      const p = phrase.trim();
      if (!checked || !p) return 'missing';
      const places = manualDetections(checked.text, p);
      if (!places.length) return 'missing';
      const before = split().hide.reduce((n, d) => n + d.end - d.start, 0);
      for (const d of places) shown.delete(idOf(d));
      if (!phrases.includes(p)) phrases.push(p);
      lastSplit = null;
      const after = split().hide.reduce((n, d) => n + d.end - d.start, 0);
      return after > before ? 'hidden' : 'already';
    },

    original(): OriginalPiece[] {
      if (!checked) return [];
      const { hide, leave } = split();
      const out: OriginalPiece[] = [];
      let at = 0;
      for (const d of [...hide, ...leave].sort((a, b) => a.start - b.start)) {
        if (d.start > at) out.push({ text: checked.text.slice(at, d.start) });
        out.push({ text: d.value, id: idOf(d), hidden: isHidden(d), unsure: d.confidence < SURE });
        at = d.end;
      }
      if (at < checked.text.length) out.push({ text: checked.text.slice(at) });
      return out;
    },
    /** Null unless the current text passed its check. */
    safe(): ProtectResult | null { return checked && vault.protect(checked.text, split().hide); },
    restore(reply: string): RestoreResult { return vault.restore(reply); },

    clear() {
      turn++;
      lastSplit = null;
      checked = null;
      phrases = [];
      shown.clear();
      vault.clear();
    },
  };
}
export type Session = ReturnType<typeof createSession>;
