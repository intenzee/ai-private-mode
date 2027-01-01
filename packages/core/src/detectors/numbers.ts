/** Aadhaar, card, phone and account numbers: everything that is mostly digits. */
import { luhn, verhoeff } from '../checksums.ts';
import type { LabelKind } from '../labels.ts';
import { scanDetector, type Context, type Group, type Scan } from '../scan.ts';
import type { Detection, Detector } from '../types.ts';
import { isLandline } from './citycodes.ts';

/** One or more neighbouring digit groups read as a single number. */
interface Window {
  start: number;
  end: number;
  digits: string;
  /** Group lengths, such as "4-4-4". */
  shape: string;
  seps: string[];
  /** Made of several groups, with one more of the same length joined the same way, so this is a slice of something longer. */
  sliced: boolean;
  /** Nothing is joined to it in the same way on either side. */
  whole: boolean;
  /** Only followed by a long group, which must be another number. */
  beforeLong: boolean;
}

const sameSep = (a: string | undefined, b: string | undefined) => a !== undefined && a === b;
const size = (g: Group) => g.end - g.start;

const USUAL_GROUPS = 6;

function* windows(scan: Scan, min: number, max: number, maxGroups: number): Generator<Window> {
  const { groups, t } = scan;
  for (let i = 0; i < groups.length; i++) {
    let total = 0;
    let labelled: boolean | undefined;
    for (let j = i; j < groups.length && j - i < maxGroups; j++) {
      if (j > i && groups[j]!.sep === undefined) break;
      total += size(groups[j]!);
      if (total > max) break;
      if (total < min) continue;
      // Only a label or a plus sign can make sense of a number in this many pieces.
      if (j - i >= USUAL_GROUPS) {
        labelled ??= /[+(]/.test(t.slice(Math.max(0, groups[i]!.start - 2), groups[i]!.start)) || scan.hasLabelNear(groups[i]!.start, groups[i]!.start + 2 * max);
        if (!labelled) break;
      }
      const parts = groups.slice(i, j + 1);
      const seps = parts.slice(1).map((g) => g.sep!);
      const left = groups[i]!.sep;
      const right = groups[j + 1]?.sep;
      const joinedLeft = seps.length ? sameSep(left, seps[0]) : left !== undefined;
      const joinedRight = seps.length ? sameSep(right, seps.at(-1)) : right !== undefined;
      yield {
        start: parts[0]!.start,
        end: parts.at(-1)!.end,
        digits: parts.map((g) => t.slice(g.start, g.end)).join(''),
        shape: parts.map(size).join('-'),
        seps,
        sliced: seps.length > 0 && ((joinedLeft && size(groups[i - 1]!) === size(parts[0]!)) || (joinedRight && size(groups[j + 1]!) === size(parts.at(-1)!))),
        whole: !joinedLeft && !joinedRight,
        beforeLong: !joinedLeft && joinedRight && size(groups[j + 1]!) >= 9,
      };
    }
  }
}

const uniform = (seps: string[]) => seps.every((s) => s === seps[0] || (/\s/.test(s) && /\s/.test(seps[0]!)));
/** A label of another kind claims this number. */
const foreign = (c: Context, own: readonly LabelKind[]) => c.nearest !== undefined && !own.includes(c.nearest) && c.nearest !== 'ACCOUNT_WEAK' && c.nearest !== 'UPI' && c.nearest !== 'EMAIL' && c.nearest !== 'IFSC';
const has = (c: Context, own: readonly LabelKind[]) => c.kinds.some((k) => own.includes(k));

const AADHAAR: readonly LabelKind[] = ['AADHAAR', 'VID'];
const MASKED = /(?<![\w*•●])[\dx*•●]{4}(?:([ -])[\dx*•●]{4}){2,3}(?![\w*•●])/gi;

export function aadhaar(): Detector {
  return scanDetector('core:aadhaar', (scan, source) => {
    const out: Detection[] = [];
    for (const w of windows(scan, 10, 16, 12)) {
      const n = w.digits.length;
      if (n === 10 || n === 11 || n === 13) {
        // One or two digits short, or one too many: only when the label is right there.
        const ends = !w.seps.length || w.whole || w.beforeLong;
        if (ends && !/-1(?:-|$)|^1-/.test(w.shape) && scan.hasLabelNear(w.start, w.end) && scan.beside('AADHAAR', w.start, w.end)
          && scan.standsAlone(w.start, w.end) && !scan.isAmount(w.start, w.end)) {
          // Ten digits starting 6 to 9 are more likely a phone number, which wins at 0.6.
          out.push(scan.make('AADHAAR', w.start, w.end, n === 10 ? 0.55 : 0.65, source));
        }
        continue;
      }
      if (n !== 12 && n !== 16) continue;
      if (/^(?:123456789012|(\d)\1+)$/.test(w.digits) && scan.isSample(w.start, w.end)) continue;
      const standard = w.shape === '12' || w.shape === '4-4-4' || w.shape === '16' || w.shape === '4-4-4-4';
      const ok = verhoeff(w.digits);
      if (!scan.hasLabelNear(w.start, w.end) && !(n === 12 && standard && ok)) continue;
      if (!scan.standsAlone(w.start, w.end)) continue;
      const c = scan.context(w.start, w.end);
      const own = has(c, AADHAAR);
      if (!own || c.harmless) {
        if (n === 16 || !ok || !standard || w.sliced || !/^[2-9]/.test(w.digits) || (!own && c.harmless) || /^(\d)\1+$/.test(w.digits)) continue;
        if (!own && (scan.looksHarmless(w.start, w.end) || !uniform(w.seps) || w.seps.every((s) => s.includes('\n')) && w.seps.length)) continue;
        // "2019 2020 2021" can pass the check by chance.
        if (/^(?:(?:19|20)\d\d){3}$/.test(w.digits) && w.seps.length) continue;
        out.push(scan.make('AADHAAR', w.start, w.end, foreign(c, AADHAAR) ? 0.6 : 0.9, source));
      } else if (n === 16) {
        if (c.nearest === 'VID' || (c.nearest === 'AADHAAR' && standard)) out.push(scan.make('AADHAAR', w.start, w.end, c.nearest === 'VID' ? 0.97 : 0.7, source));
      } else if (ok || !foreign(c, AADHAAR)) {
        if ((standard && !w.sliced) || w.whole) out.push(scan.make('AADHAAR', w.start, w.end, ok ? 0.98 : 0.7, source));
      }
    }
    for (const m of scan.t.matchAll(MASKED)) {
      if (m[0].length > 14 || !/\d{2}/.test(m[0]) || !/[x*•●]{4}/i.test(m[0])) continue;
      out.push(scan.make('AADHAAR', m.index, m.index + m[0].length, 0.75, source));
    }
    for (const m of scan.t.matchAll(/(?<![\w*•●])[x*•●]{8}\d{4}(?!\w)/gi)) {
      if (scan.context(m.index, m.index + 12).nearest === 'AADHAAR') out.push(scan.make('AADHAAR', m.index, m.index + 12, 0.75, source));
    }
    return out;
  });
}

const CARD: readonly LabelKind[] = ['CARD', 'CVV'];
const CARD_SHAPES = new Set(['16', '4-4-4-4', '15', '4-6-5', '4-6-4', '19', '4-4-4-4-3', '8-8']);

/** Visa, Mastercard, RuPay, Amex, Diners, JCB, Discover, Maestro and UnionPay, with their lengths. */
function knownCard(d: string): boolean {
  const n = d.length;
  const two = Number(d.slice(0, 2));
  const four = Number(d.slice(0, 4));
  if (d[0] === '4') return n === 13 || n === 16 || n === 19;
  if ((two >= 51 && two <= 55) || (four >= 2221 && four <= 2720)) return n === 16;
  if (two === 34 || two === 37) return n === 15;
  if (two === 36 || two === 38 || two === 39 || (four >= 3000 && four <= 3059)) return n >= 14;
  if (four >= 3528 && four <= 3589) return n >= 16;
  return (two === 60 || two === 62 || two === 64 || two === 65 || two === 67 || two === 81 || two === 82 || two === 50 || (two >= 56 && two <= 58)) && n >= 16;
}

export function card(): Detector {
  return scanDetector('core:card', (scan, source) => {
    const out: Detection[] = [];
    for (const w of windows(scan, 13, 19, 19)) {
      const standard = CARD_SHAPES.has(w.shape);
      const good = standard && luhn(w.digits) && knownCard(w.digits) && !/^(\d)\1+$/.test(w.digits);
      if (!good && !scan.hasLabelNear(w.start, w.end)) continue;
      if (!scan.standsAlone(w.start, w.end)) continue;
      const c = scan.context(w.start, w.end);
      const own = c.nearest !== undefined && CARD.includes(c.nearest);
      if (own && (w.whole || (standard && !w.sliced))) {
        out.push(scan.make('CARD', w.start, w.end, good ? 0.98 : luhn(w.digits) ? 0.85 : 0.72, source));
      } else if (good && !w.sliced && uniform(w.seps)) {
        if (c.harmless && !has(c, CARD) && !w.seps.length) continue;
        if (!w.seps.length && !has(c, CARD) && scan.looksHarmless(w.start, w.end)) continue;
        out.push(scan.make('CARD', w.start, w.end, foreign(c, CARD) ? 0.62 : 0.95, source));
      }
    }
    for (const m of scan.t.matchAll(MASKED)) {
      if (m[0].length === 19 && /\d{2}/.test(m[0]) && /[x*•●]{2}/i.test(m[0])) out.push(scan.make('CARD', m.index, m.index + 19, 0.75, source));
    }
    for (const m of scan.t.matchAll(/(?<![\w*•●])(?:\d{4,6})?[x*•●]{2,15}[ -]?\d{4}(?!\w)/gi)) {
      if (scan.context(m.index, m.index + m[0].length).nearest === 'CARD') out.push(scan.make('CARD', m.index, m.index + m[0].length, 0.6, source));
    }
    // An expiry date only means something next to a card.
    for (const m of scan.t.matchAll(/(?<![A-Za-z])(?:expiry|expires?|exp|valid (?:thru|till|through|upto)|एक्सपायरी)(?: ?date)?[\s:.=-]{0,4}(?:(?:is|on|hai)\s)?\s?((?:0?[1-9]|1[0-2]) ?[/-] ?(?:20)?\d\d)(?![\d/-])/gi)) {
      const end = m.index + m[0].length;
      if (scan.near(CARD, m.index, end, 120)) out.push(scan.make('CARD', end - m[1]!.length, end, 0.75, source));
    }
    return out;
  });
}

const PHONE: readonly LabelKind[] = ['PHONE', 'LANDLINE'];
const MOBILE_SHAPES = new Set(['10', '5-5', '4-3-3', '3-3-4', '3-4-3', '4-6', '6-4', '2-4-4', '2-8', '3-7', '7-3', '5-3-2', '5-2-3', '4-2-4']);

/** With dots and no label, only groupings that a decimal, an IP address or a version would not have. */
const DOTTED_SHAPES = new Set(['5-5', '3-3-4', '4-3-3']);

/** Words right after a mobile number that only fit a phone: "par call karo", "is my other number". They beat maths and amounts. */
const SPOKEN_OF = /^ ?(?:(?:[+,&/]|and|or|aur|ya|और|या) ?(?:\+91[ -]?)?[6-9][\d -]{9,12} ?)?(?:(?:par|pe|per|pr|ko|se|पर|पे|को|से) (?:call|phone|fone|whats ?app|sms|msg|message|missed call|ring|baat|contact|कॉल|फोन|फ़ोन|मैसेज|बात|संपर्क)|(?:is |hai |it's )?(?:my|his|her|our|their|mera|meri|uska|unka|iska) (?:\w+ )?(?:number|no|phone|mobile)|(?:dono |both |ye |yeh |this )?(?:numbers?|no) (?:block|save|switch|busy|band))(?![a-z])/i;

/** Takes the country code or leading zero off. Returns the ten digits and how they were grouped. */
function subscriber(w: Window): { digits: string; shape: string } | undefined {
  const prefix = /^(?:00910?|0?910?|0)(?=\d{10}$)/.exec(w.digits)?.[0] ?? '';
  if (w.digits.length - prefix.length !== 10) return undefined;
  let drop = prefix.length;
  const shape: number[] = [];
  for (const n of w.shape.split('-').map(Number)) {
    const left = Math.max(0, n - drop);
    drop = Math.max(0, drop - n);
    if (left) shape.push(left);
  }
  return { digits: w.digits.slice(prefix.length), shape: shape.join('-') };
}

export function phone(): Detector {
  return scanDetector('core:phone', (scan, source) => {
    const { t } = scan;
    const out: Detection[] = [];
    for (const w of windows(scan, 6, 15, 14)) {
      const lead = t.slice(Math.max(0, w.start - 4), w.start);
      const indian = /\+ ?\(?$/.test(lead) && /^910?[6-9]\d{9}$/.test(w.digits);
      // "5 +12345678" is a sum, so other countries need a clearer start.
      const plus = indian || /(?<![\d)=] ?)\+ ?\(?$/.test(lead);
      const labelled = scan.hasLabelNear(w.start, w.end);
      const sub = w.digits.length >= 10 ? subscriber(w) : undefined;
      const mobile = sub !== undefined && /^[6-9]/.test(sub.digits) && !/^(\d)\1+$/.test(sub.digits);
      const landline = w.seps.length > 0 && (w.whole || w.beforeLong) && isLandline(w.digits, w.shape, w.seps);
      if (!labelled && !plus && !landline && !(mobile && MOBILE_SHAPES.has(sub.shape))) continue;
      if (!scan.standsAlone(w.start, w.end) || scan.isAmount(w.start, w.end)) continue;
      const c = scan.context(w.start, w.end);
      const own = has(c, PHONE);
      const nearestOwn = c.nearest !== undefined && PHONE.includes(c.nearest);
      let confidence = 0;
      if (plus) {
        if (w.digits.startsWith('91') && sub !== undefined) confidence = 0.95;
        else if (!w.digits.startsWith('91') && w.digits.length >= 9 && w.whole && !scan.looksHarmless(w.start, w.end) && !c.harmless) confidence = 0.7;
      } else if (mobile && MOBILE_SHAPES.has(sub.shape) && !(w.sliced && !nearestOwn)) {
        if (nearestOwn) confidence = 0.95;
        else if (SPOKEN_OF.test(t.slice(w.end, w.end + 60))) confidence = 0.8;
        // "98.76543210" is a decimal number.
        else if (c.harmless || (w.seps.some((s) => s.includes('.')) && !DOTTED_SHAPES.has(sub.shape))) confidence = 0;
        else if (scan.looksHarmless(w.start, w.end) && !own) confidence = 0;
        else confidence = foreign(c, PHONE) ? 0.6 : w.seps.some((s) => s.includes('\n')) ? 0 : 0.85;
      } else if (nearestOwn && w.whole) {
        const tollFree = /^0?18[06]0/.test(w.digits);
        if (mobile) confidence = 0.9;
        else if (tollFree) confidence = 0;
        else if (sub !== undefined) confidence = 0.7;
        else if (c.nearest === 'LANDLINE' && w.digits.length <= 8) confidence = 0.7;
      }
      // A clear city code and grouping is enough, but the user should check it.
      if (!confidence && landline && !c.harmless && !foreign(c, PHONE) && !has(c, ['ACCOUNT_WEAK']) && !scan.looksHarmless(w.start, w.end)) confidence = 0.65;
      if (!confidence) continue;
      let start = w.start;
      if (plus) start = t.lastIndexOf('+', w.start);
      // Keep "(022) 2345 6789" in one piece.
      if (t[start - 1] === '(' && t.slice(start, w.end).includes(')')) start--;
      out.push(scan.make('PHONE', start, w.end, confidence, source));
    }
    return out;
  });
}

const besideIfsc = (t: string, start: number, end: number): boolean =>
  /^[ ,;|/\n-]{1,4}[A-Z]{4}0[A-Z0-9]{6}(?![A-Za-z0-9])/.test(t.slice(end, end + 17))
  || /(?<![A-Za-z0-9])[A-Z]{4}0[A-Z0-9]{6}[ ,;|/\n-]{1,4}$/.test(t.slice(Math.max(0, start - 17), start));

export function account(): Detector {
  return scanDetector('core:account', (scan, source) => {
    const out: Detection[] = [];
    const strength = (start: number, end: number): number => {
      const k = scan.context(start, end).nearest;
      if (k === 'ACCOUNT') return 0.88;
      // Transfer details often give just a number next to an IFSC code.
      return k === 'ACCOUNT_WEAK' || k === 'IFSC' || (k === undefined && besideIfsc(scan.t, start, end)) ? 0.7 : 0;
    };
    for (const w of windows(scan, 9, 18, 9)) {
      const single = !w.seps.length;
      if (!scan.hasLabelNear(w.start, w.end) && !(single && besideIfsc(scan.t, w.start, w.end))) continue;
      if (!single && (!w.whole || !uniform(w.seps) || w.shape.split('-').some((n) => Number(n) < 2 || Number(n) > 8))) continue;
      const confidence = strength(w.start, w.end);
      if (!confidence || !scan.standsAlone(w.start, w.end) || scan.isAmount(w.start, w.end) || scan.inUrl(w.start)) continue;
      out.push(scan.make('ACCOUNT', w.start, w.end, confidence, source));
    }
    for (const m of scan.t.matchAll(/(?<![\w*•●])\d{0,6}[x*•●]{2,15}[ -]?\d{3,6}(?!\w)/gi)) {
      const end = m.index + m[0].length;
      if (strength(m.index, end) === 0.88) out.push(scan.make('ACCOUNT', m.index, end, 0.6, source));
    }
    return out;
  });
}
