/**
 * Looser signs of a secret, for how people really write: the word "code" in one
 * sentence and the number in the next, or a list where only the heading says "passwords".
 */
import type { Scan } from '../scan.ts';

/** Six digits, as sent in most one-time codes, whole or in groups. */
export const SIX = '\\d{6}|\\d{3}[ -]\\d{3}|\\d{2}[ -]\\d{2}[ -]\\d{2}';
const NUMBER = new RegExp(`(?<![\\w,./:₹#$-])(?<!\\d[ -])(?:${SIX}|\\d{4,8})(?![\\w]|[./:,-]\\d|[ -]\\d)`, 'g');
const BREAK = /[.!?।]\s+|\n+/g;

/** Passing a code on: "told him", "bata diya". Words that also suit money ("gave") only count for six digits. */
const SAID = /(?<![a-z])(?:told|tell|said|say|says|read|typed|type|entered|enter|dictated|texted|bata|bataya|batayi|batao|bataiye|bol|bola|likha|dala|daala|daal|dal)(?![a-z])|बता|बोल|लिखा|डाल/i;
const PASSED = /(?<![a-z])(?:gave|give|giving|sent|send|shared|share|forwarded|got|received|came|asked|asking|asks|wants|diya|di|de|dedo|bhej|bheja|bhejo|aaya|aya|aayi|mila|maang|mang|maanga|manga)(?![a-z])|दिया|दे|भेज|आया|मिला|मांग|माँग/i;
/** "it is 4409", "ye tha 4409", right before the number. */
const POINTS = /(?:^|[^a-z])(?:it|that|this|which|number|code|ye|yeh|wo|woh|vo|यह|ये|वह|वो|कोड)(?:\s?(?:is|was|'s|hai|tha|है|था))?\s*[:=-]?\s*$/i;
export const MONEY = /(?<![a-z])(?:paid|pay|paying|cost|costs|spent|worth|lost|lose|transfer\w*|debit\w*|credit\w*|deduct\w*|withdr\w*|loan|loss|amount|balance|salary|price|rs|inr|rupees|rupaye|rupay|lakh|paise|paisa|kat|kate|budget)(?![a-z])|₹|रुपये|रूपये|पैसे/i;
const OTHER_NUMBER = /(?<![a-z])(?:room|flat|house|plot|shop|sector|page|ward|bus|train|flight|ext|extension|year|since|pin|block|version|line|gate|seat|model|ticket|order|error|status|area|around|about|nearly|over)(?: ?(?:no\.?|number|code))?\s*[:#-]?\s*$/i;
const NOT_A_CODE_WORD = /(?<![a-z])(?:error|status|http|exit|promo|coupon|discount|offer|country|product|postal|pin|source|fault|referral)\W+(?:[\w']+\W+){0,2}$/i;
const THINGS = /^\W{0,2}(?:errors?|lines?|bytes?|characters?|chars?|digits?|times|files?|users?|people|units?|words?|votes?|views?|followers|customers|steps?|km|kg)(?![a-z])/i;

/** What short codes are for, and the offers and faults that also come with a "code". */
const SERVICE = /(?<![a-z])(?:sign(?:ing)?[ -]?(?:in|up)|log(?:ging)?[ -]?in|ride|trip|cab|driver|rider|deliver(?:y|ies)|pick-?up|parcel|verif\w*|otp|account|wallet|device)(?![a-z])|लॉगिन|डिलीवरी|राइड|सत्यापन|वेरिफ/i;
const NOT_SERVICE = /(?<![a-z])(?:errors?|fail\w*|denied|invalid|discount|off|offer|cashback|free|coupon|promo|product|postal|pin)(?![a-z])/i;

interface Found { start: number; end: number; confidence: number }

/** Is the number at [s, e) the code that the cue speaks of? `gap` is the text between cue and number. */
function weigh(scan: Scan, s: number, e: number, gap: string, clear: boolean, crossed: boolean): number {
  const { t } = scan;
  const digits = t.slice(s, e).replace(/\D/g, '');
  const six = digits.length === 6;
  if (!six && /[ -]/.test(t.slice(s, e))) return 0;
  const lead = t.slice(Math.max(0, s - 90), s).split(/[.!?।]\s+|\n/).at(-1)!;
  const tail = t.slice(e, e + 30).split(/[.!?।\n]/)[0]!;
  if (MONEY.test(lead.slice(-35)) || MONEY.test(tail.slice(0, 18)) || OTHER_NUMBER.test(lead) || THINGS.test(tail) || scan.isAmount(s, e) || scan.inUrl(s)) return 0;
  const c = scan.context(s, e);
  if (c.nearest !== undefined && c.nearest !== 'SECRET' && c.nearest !== 'CODE') return 0;
  const points = POINTS.test(lead);
  const said = SAID.test(lead.slice(-30)) || SAID.test(tail.slice(0, 18));
  const passed = PASSED.test(lead.slice(-30)) || PASSED.test(tail.slice(0, 18));
  const touching = !crossed && /^[\s:=#-]*(?:(?:is|was|hai|number|no|है)[\s:=#-]+){0,2}$/i.test(gap);
  if (six) {
    if (touching || points) return 0.8;
    // A round figure is more likely money.
    if (/000$/.test(digits)) return 0;
    return said || passed ? 0.7 : 0;
  }
  if (/^(?:19|20)\d\d$/.test(digits)) return 0;
  // "Code is 55190 for your ride", "Your delivery code is 5519"
  const around = `${t.slice(Math.max(0, s - gap.length - 40), s).split(/[.!?।]\s|\n/).at(-1)!} ${t.slice(e, e + 60).split(/[.!?।]\s|\n/)[0]!}`;
  if (touching && SERVICE.test(around) && !NOT_SERVICE.test(around)) return 0.8;
  return (clear || said) && (points || said) ? 0.65 : 0;
}

/**
 * The number that a cue at [start, end) speaks of, up to one sentence away.
 * `clear` is true for "OTP" and "verification code", false for a plain "code".
 */
export function numberNearCue(scan: Scan, start: number, end: number, clear: boolean): Found | undefined {
  const { t } = scan;
  if (!clear && NOT_A_CODE_WORD.test(t.slice(Math.max(0, start - 40), start))) return undefined;
  const ahead = t.slice(end, end + 120);
  const breaks = [...ahead.slice(0, 100).matchAll(BREAK)];
  const limit = breaks[1]?.index ?? 110;
  NUMBER.lastIndex = 0;
  const next = NUMBER.exec(ahead);
  if (next && next.index < limit && next.index + next[0].length < 120) {
    const s = end + next.index;
    const e = s + next[0].length;
    const confidence = weigh(scan, s, e, ahead.slice(0, next.index), clear, breaks[0] !== undefined && breaks[0].index < next.index);
    if (confidence) return { start: s, end: e, confidence };
  }
  // "I told him 730164. He had asked for the code."
  const from = Math.max(0, start - 100);
  const behind = t.slice(from, start);
  const last = [...behind.matchAll(NUMBER)].at(-1);
  if (!last || last[0].replace(/\D/g, '').length !== 6 || (from > 0 && last.index === 0)) return undefined;
  if ([...behind.slice(last.index).matchAll(BREAK)].length > 1) return undefined;
  const s = from + last.index;
  const e = s + last[0].length;
  const confidence = weigh(scan, s, e, 'before', clear, true);
  return confidence ? { start: s, end: e, confidence } : undefined;
}

const SECRET_WORD = /(?<![a-z])(?:pass ?words?|passwd|pwd|passcodes?|pins?(?! ?-?code)|credentials|logins?(?: details?)?)(?![a-z0-9_])|पासवर्ड/i;
/** "my passwords:", "Login details -", or just "Passwords". */
const HEADING = /^[^:=]{0,50}(?:[:=-]|hain?|है|हैं)\s*$/i;
const BARE_HEADING = /^(?:\S+ ){0,4}(?:passwords|passcodes|credentials|logins|login details|पासवर्ड)$/i;
/** "2) gmail - Kavya@1994": a name, a separator, then the value as the last word. */
const ITEM = /^(?:[-*•]|\d{1,2}[.)])?\s*([^\s:=|][^:=|\n]{0,40}?)\s*(\s-+>?\s|[:=|]|->|-(?=\s)|\s)\s*(?:\S{1,60}\s?[/|,]\s?)?(\S{3,64})$/;
const NOT_A_SITE = /(?<![a-z])(?:users?|user ?name|user ?id|id|name|date|dob|time|address|city|model|version|size|colou?r|type|brand|url|link|e-?mail(?= *$)|from|to|subject|class|roll|blood|hb|phone|email id)(?![a-z])/i;

export interface ListItem { start: number; end: number; value: string; key: string; separated: boolean; underHeading: boolean }

/** Lines of a list in which at least one line, or the heading, speaks of passwords. */
export function credentialItems(t: string): ListItem[] {
  const out: ListItem[] = [];
  let block: { text: string; at: number }[] = [];
  const flush = (): void => {
    const heading = block.findIndex((l) => SECRET_WORD.test(l.text) && (HEADING.test(l.text) || BARE_HEADING.test(l.text)));
    const listed = block.some((l) => SECRET_WORD.test(l.text) && /[:=]|\s-\s/.test(l.text) && ITEM.test(l.text));
    if (heading !== -1 || listed) {
      block.forEach((l, i) => {
        const m = ITEM.exec(l.text);
        if (!m || SECRET_WORD.test(m[1]!) || NOT_A_SITE.test(m[1]!)) return;
        const start = l.at + l.text.length - m[3]!.length;
        out.push({ start, end: l.at + l.text.length, value: m[3]!, key: m[1]!, separated: m[2]!.trim() !== '', underHeading: heading !== -1 && i > heading });
      });
    }
    block = [];
  };
  let at = 0;
  for (const line of t.split('\n')) {
    // "my passwords: gmail - a, insta - b" is a list on one line.
    const inline = line.length <= 400 ? /^([^:\n]{0,50}:)(?=.*(?:\s-|[:=]).*[,;])/.exec(line) : null;
    const parts = inline && SECRET_WORD.test(inline[1]!) ? [inline[1]!, ...line.slice(inline[1]!.length).split(/(?<=[,;])/)] : [line];
    let p = at;
    for (const part of parts) {
      const text = part.replace(/^\s+/, '');
      const clean = text.replace(/[\s,;]+$/, '');
      if (clean) block.push({ text: clean.length <= 130 ? clean : '', at: p + part.length - text.length });
      p += part.length;
    }
    // One empty line may follow a heading.
    if (!line.trim() && block.length && !HEADING.test(block.at(-1)!.text)) flush();
    at += line.length + 1;
  }
  flush();
  return out;
}
