/** Passwords, PINs, card security codes and one-time codes. Only context can tell these from ordinary words. */
import { CANONICAL } from '../placeholders.ts';
import { scanDetector, type Scan } from '../scan.ts';
import { credentialItems, MONEY, numberNearCue, SIX } from './cues.ts';
import type { Detection, Detector } from '../types.ts';

const words = (s: string) => new Set(s.trim().split(/\s+/));

/** Words that follow "password" without being one. */
const NOT_A_PASSWORD = words(`
a an the my your our his her their this that it its is was are be been not no yes or and if in on at to for from of with by as
so too very still also just only again now here there when where why how what which who same different new old
broken stuck gone useless weird confusing funny sad dead down ok okay fine great perfect
reset resetting change changed changing update updated forgot forget forgotten lost recover recovery recovered working work works worked
wrong incorrect correct right invalid valid required optional missing empty blank null none nil undefined unknown true false string str text
input field label type box hint manager managers generator policy policies rule rules protected protection protect strength strong weak
secure secured safe unsafe short long simple complex easy hard good bad common expired expiring expire expires locked unlocked disabled enabled
set unset saved stored hidden visible shown hashed encrypted leaked stolen hacked compromised exposed shared sent needed necessary
must should can could will would may might cannot can't won't doesn't isn't wasn't has have had does do did done
please help issue issues problem problems error errors failed fails fail failing prompt page link email mail mails sms login log username user users
account accounts app website site wifi bank minimum maximum min max characters character digits digit letters length case sensitive match mismatch
matching reuse twice once always never every any some all both there's above below following next previous default confirmation confirm verification
authentication auth security safety file files word words phrase hash salt database db table column variable param parameter request response
secret private important confidential pending ready available unavailable accepted rejected denied allowed blocked asked asking ask
share sharing enter entering entered type typing typed submit check checking checked verify try trying tried use using used keep keeping store
iphone github youtube linkedin paypal phonepe netbanking onedrive gmail facebook instagram google
ka ki ke ko se me mein mai main par pe hai hain h tha thi the ho hua hui gaya gayi gya raha rahi kya kyu kyun kyon kaise kaha kahan kab kaun
nahi nahin nhi mat bhi hi to toh wo woh ye yeh mera meri mere apna apni aapka aap mujhe mujhko tum bhool bhul bhula bhoola yaad galat sahi
bata batao bataye batana bhejo bheja badal badalna badla badlo badalne banao banana bana dalo daal dalna likho likha rakho rakha set karna karo kare kar kiya
chahiye kuch koi ek do wala wali wrong alag purana naya bahut kamzor mazboot
का की के को से में पर है हैं था थी थे हो हुआ गया गई रहा रही क्या क्यों कैसे कहां कहाँ कब कौन नहीं मत भी ही तो वह यह ये मेरा मेरी मेरे अपना आपका आप मुझे
भूल भूला याद गलत सही बता बताओ बताएं भेजो बदल बदलना बदला बदलो बदलें बनाओ बनाएं डालो डालें लिखो रखो रीसेट करना करो करें किया चाहिए कुछ कोई एक और या नया पुराना
मजबूत कमजोर सुरक्षित जरूरी ज़रूरी गुम चोरी लीक सेट मैनेजर
`);

const OTP_LABEL = '(?<![A-Za-z])(?:otps?|o\\.t\\.p\\.?|one[- ]?time[- ]?(?:password|passcode|pass code|pin|code)|(?:verification|verify|security|log-?in|sign-?in|authentication|auth|access|2fa)[ -]code'
  + '|(?:your|my|ur) (?!(?:pin|postal|zip|area|promo|coupon|product|discount|referral|error|order|item|booking|branch|ifsc|source|country|qr|bar|std|gift|invite)\\b)(?:\\w{1,15} )?code(?=\\s+is\\b|\\s*:))(?![A-Za-z0-9_])'
  + '|(?<=\\d{4} is (?:the|your|my|ur) (?:\\w{1,15} )?)(?<!(?:pin|postal|zip|area|promo|coupon|product|discount|referral|error|order|item|branch|country|gift) )code(?![A-Za-z0-9_])'
  + '|ओटीपी|ओ\\.? ?टी\\.? ?पी\\.?|(?:वेरिफिकेशन|सत्यापन) कोड';
const PASSWORD_LABEL = '(?<![A-Za-z])(?:pass ?words?|passwd|pswd|pwd|passcode|pass ?phrase|pasword|passward|paasword)(?![A-Za-z0-9_])|पासवर्ड|पासवार्ड|पासकोड';
const SHORT_LABEL = '(?<![A-Za-z])(?:pass|pw)(?=\\s?[:=])';
const PIN_KIND = '(?:atm|upi|m|t|card|debit card|credit card|debit|credit|security|secret|login|bank|lock|app|phone|screen|wallet|sim|my|mera|mere|meri|apna|new|old|transaction)';
const PIN_LABEL = `(?<![A-Za-z])((?:${PIN_KIND}[ -]?){0,3})pins?(?! ?-?code)(?![A-Za-z0-9_])|((?:(?:एटीएम|यूपीआई|मेरा|मेरे|कार्ड|का) ){0,3})पिन(?! ?-?कोड)`;
const CVV_LABEL = '(?<![A-Za-z])(?:cvv2?|cvc2?|card (?:security|verification) (?:code|value))(?![A-Za-z0-9_])|सीवीवी';

/** "is", ":" and other ways to join a label to its value. */
const SAYS = 'is|was|are|hai|hain|है|था|tha|->|=>|[:=]|(?:changed|set|reset|updated) (?:to|as)|ko';
/** "for my SBI account" between the label and "is". */
const ABOUT = '(?: (?:for|of|to|on|from|at)(?: [^\\s:=!?।]{1,30}){1,8}?)?';
const MINE = '(?:my|the|our|your|ur|mera|mere|meri|hamara|aapka|apka|apna|ye|yeh|this|मेरा|मेरे|मेरी|हमारा|आपका|यह|ये)';
const HAI = /^\s*(?:hai|hain|h|है|tha|था|rakha|rakho|set|kar|karo)(?![A-Za-z])/i;
const UNIT = /^\s?-?\s?(?:digits?|characters?|chars?|letters?|minutes?|mins?|sec|seconds?|times|baar|bar|days?|hours?|hrs?|rs|rupees|rupaye|अंक|अक्षर|मिनट|बार)(?![A-Za-z])/i;
const IN_YEAR = /^\s?(?:me|mein|mai|in|se|ke|में|से|के)(?![A-Za-z])/i;
const isYear = (v: string) => /^(?:19|20)\d\d$/.test(v);

const esc = (t: string, from: number, to: number) => t.slice(Math.max(0, from), to);

/** A number right after the label, or after "for ... is". Returns its offsets. */
function numberAfter(t: string, pos: number, value: string): [number, number] | undefined {
  const rest = esc(t, pos, pos + 160);
  const filler = `(?:[\\s:=#.*(),-]|(?:it|it's|which|is|was|hai|hain|है|था|tha|no|number|code|the|of|i|got|aaya|aya|aayi|mila|received|sent|ye|yeh|ko|changed to|set to|नंबर|आया|यह)(?![A-Za-z])){0,12}`;
  const m = new RegExp(`^${filler}(${value})(?![\\d]|[./:,-]\\d)`, 'i').exec(rest)
    ?? new RegExp(`^(?: (?:for|of|to|on|from|at)\\b[^\\n!?।]{1,90}?(?:\\bis\\b|\\bhai\\b|है|[:=])[\\s:-]{0,3})(${value})(?![\\d]|[./:,-]\\d)`, 'i').exec(rest);
  if (!m) return undefined;
  const end = pos + m[0].length;
  const v = m[1]!;
  const after = esc(t, end, end + 20);
  if (/^[A-Za-z_]/.test(after) && !HAI.test(after)) return undefined;
  if (UNIT.test(after) || (isYear(v) && IN_YEAR.test(after))) return undefined;
  // "OTP 1800 123 4567" is the start of a longer number.
  if (/^ \d{3}/.test(after)) return undefined;
  return [end - v.length, end];
}

/** "4821 is my ATM pin", "482913 OTP hai". `pos` is where the label starts. */
function numberBefore(t: string, pos: number, labelEnd: number, value: string): [number, number] | undefined {
  const before = esc(t, pos - 90, pos);
  const m = new RegExp(`(?<![\\w,./:₹-]|\\d[ -]|(?:rs|inr)\\.? ?)(${value})(\\s+(?:is|as|=|hai|h|was|है)(?=\\s))?(\\s+${MINE}(?:\\s+[A-Za-z\\u0900-\\u097F.]+){0,3}?)?\\s+$`, 'i').exec(before);
  if (!m) return undefined;
  if (!m[2] && !m[3] && !HAI.test(esc(t, labelEnd, labelEnd + 12))) return undefined;
  const start = pos - before.length + m.index;
  return [start, start + m[1]!.length];
}

const DIRECT = new RegExp(`(?<![\\w,./:₹#-]|\\d[ -])(?:${SIX})(?= ?[-:,]? ?$)`);
/** Six digits touching the front of the label. */
function direct(t: string, pos: number): [number, number] {
  const before = esc(t, pos - 20, pos);
  const m = DIRECT.exec(before);
  return m ? [pos - before.length + m.index, pos - before.length + m.index + m[0].length] : [-1, -1];
}

const OTP_VALUE = '(?:G-)?\\d{4,8}|\\d{3}[ -]\\d{3}|\\d{2}[ -]\\d{2}[ -]\\d{2}|\\d{4} \\d{4}|\\d(?:[ -]\\d){3,7}';

export function otp(): Detector {
  return scanDetector('core:otp', (scan, source) => {
    const { t } = scan;
    const out: Detection[] = [];
    for (const m of t.matchAll(new RegExp(OTP_LABEL, 'gi'))) {
      const end = m.index + m[0].length;
      const hit = numberAfter(t, end, OTP_VALUE) ?? numberBefore(t, m.index, end, OTP_VALUE);
      if (hit) { if (!scan.isAmount(hit[0], hit[1])) out.push(scan.make('OTP', hit[0], hit[1], 0.93, source)); continue; }
      const mixed = /^\s*(?:(?:is|hai|है)\s+|[:=-]\s*)?((?=[A-Z]*\d)(?=\d*[A-Z])[A-Z0-9]{4,8})(?![A-Za-z0-9-])/.exec(esc(t, end, end + 30));
      if (mixed) { out.push(scan.make('OTP', end + mixed[0].length - mixed[1]!.length, end + mixed[0].length, 0.85, source)); continue; }
      // "I got the OTP and entered 482913": six digits in the same sentence, unless another label claims them.
      const loose = /^[^\d\n.!?।]{1,45}[\s:](\d{6})(?![\d\w]|[./:,-]\d| \d{3})/.exec(esc(t, end, end + 60));
      // Otherwise "482913 otp aaya" or "482913 - OTP for login".
      const [s, e] = loose && !MONEY.test(loose[0]) ? [end + loose[0].length - 6, end + loose[0].length] : direct(t, m.index);
      if (s >= 0 && !scan.isAmount(s, e) && !UNIT.test(t.slice(e, e + 12)) && ['SECRET', undefined].includes(scan.context(s, e).nearest)) {
        out.push(scan.make('OTP', s, e, 0.7, source));
        continue;
      }
      const near = numberNearCue(scan, m.index, end, true);
      if (near) out.push(scan.make('OTP', near.start, near.end, near.confidence, source));
    }
    // A plain "code" needs more: six digits beside it, or someone passing it on.
    for (const l of scan.labels) {
      if (l.kind !== 'CODE') continue;
      const near = numberNearCue(scan, l.start, l.end, false);
      if (near) out.push(scan.make('OTP', near.start, near.end, near.confidence, source));
    }
    return out;
  });
}

interface Word { value: string; start: number; end: number; quoted: boolean }

const CLOSERS: Record<string, string> = { ')': '(', ']': '[', '}': '{', '>': '<' };

/** Reads one word, or a quoted phrase, and drops punctuation that belongs to the sentence. */
function readWord(t: string, pos: number): Word | undefined {
  const quote = t[pos]!;
  if (quote && '"\'`'.includes(quote)) {
    const close = t.slice(pos + 1, pos + 130).search(new RegExp(`[${quote}\\n]`));
    if (close > 0 && t[pos + 1 + close] === quote) return { value: t.slice(pos + 1, pos + 1 + close), start: pos + 1, end: pos + 1 + close, quoted: true };
    pos++;
  }
  let value = /^\S{1,128}/.exec(t.slice(pos, pos + 128))?.[0] ?? '';
  if (/^[([]/.test(value) && /[)\]][.,;]?$/.test(value)) { value = value.slice(1); pos++; }
  for (;;) {
    const last = value.at(-1);
    if (last === undefined) return undefined;
    const opener = CLOSERS[last];
    if ('.,;:।?"\'`'.includes(last) || (opener && !value.includes(opener))) value = value.slice(0, -1);
    else break;
  }
  return { value, start: pos, end: pos + value.length, quoted: false };
}

const CODE = /^(?:[\w.$]+\(|(?:process|os|env|req|request|this|self|config|settings|form|body|data|user|props|state)\.|\$\{|\{\{|<[\w /-]+>?$|%\w+%$|https?:|\/\/)/i;
const hasSecretShape = (v: string) =>
  (/\d/.test(v) && /[^\d\s.,/-]/.test(v) && !/^\d+(?:st|nd|rd|th|min|mins|sec|hrs?|days?|chars?|x\d*|\+)$/i.test(v))
  || /^\d{4,}$/.test(v)
  || (/[@#$%^&*!_+=~]/.test(v) && /[\p{L}\d]/u.test(v));

/** How sure we are that `w` is a password, from its look and how it is introduced. 0 means it is not. */
function judge(t: string, w: Word, how: 'says' | 'bare'): number {
  const v = w.value;
  const low = v.toLowerCase();
  if (v.length < 3 || NOT_A_PASSWORD.has(low) || CODE.test(v) || /^[*•●.xX_-]+$/.test(v)) return 0;
  if (v.search(CANONICAL) !== -1 || /^[A-Za-z_$][A-Za-z_$]*(?:password|passwd|pwd)[A-Za-z_$]*$/i.test(v) || /^(?:password|passwd|pwd)[A-Z_][A-Za-z_$]*$/.test(v)) return 0;
  const after = t.slice(w.end, w.end + 24);
  if (w.quoted) return how === 'says' || hasSecretShape(v) ? 0.92 : 0;
  // "Password: Username:" is an empty form.
  if (/^\s?[:=(]/.test(after) && !hasSecretShape(v)) return 0;
  if (hasSecretShape(v)) {
    if (/^\d+$/.test(v) && (UNIT.test(after) || (isYear(v) && IN_YEAR.test(after)))) return 0;
    if (how === 'bare' && /^[\w.+-]+@[\w-]+\.\w+/.test(v)) return 0;
    return how === 'says' ? 0.93 : 0.85;
  }
  if (!/^[\p{L}\p{M}'-]+$/u.test(v)) return 0;
  const mixedCase = /[a-z][A-Z]/.test(v);
  if (how === 'says') {
    if (mixedCase) return 0.85;
    if (/(?:ed|ing|able|ible)$/.test(low)) return 0;
    const ends = /^(?:\s*$|[.,;!?)।"']|\s*\n|\s+(?:and|aur|or|hai|h|but|please|pls|username|user|for|और|है)(?![A-Za-z]))/i.test(after);
    return ends ? 0.7 : 0;
  }
  return HAI.test(after) ? 0.65 : 0;
}

function passwords(scan: Scan, source: string): Detection[] {
  const { t } = scan;
  const out: Detection[] = [];
  const otps = [...t.matchAll(new RegExp(OTP_LABEL, 'gi'))].map((m): [number, number] => [m.index, m.index + m[0].length]);
  const says = new RegExp(`^["'\\]*]{0,3}${ABOUT}\\s{0,3}(?:(?<=\\s)|(?=[:=-]))(?:(?:${SAYS})[\\s:=*-]{0,4}|- {0,2})(?=\\S)`, 'i');
  let k = 0;
  for (const m of t.matchAll(new RegExp(`${PASSWORD_LABEL}|${SHORT_LABEL}`, 'gi'))) {
    const end = m.index + m[0].length;
    while (k < otps.length && otps[k]![1] <= m.index) k++;
    if (k < otps.length && otps[k]![0] <= m.index) continue;
    const rest = esc(t, end, end + 320);
    const joined = says.exec(rest);
    let hit: Word | undefined;
    let sure = 0;
    // "my passcode, it is 4409", "I forgot my password. It was Tiger#12"
    const pointed = /^(?:[,.;:]| -)? {0,2}(?:it|which|that|jo|wo|woh|ye|yeh)(?: is| was|'s| hai| tha)\s*[:-]?\s*(?=\S)/i.exec(rest);
    if (pointed) {
      hit = readWord(t, end + pointed[0].length);
      if (hit && hasSecretShape(hit.value) && !isYear(hit.value)) sure = Math.min(0.85, judge(t, hit, 'says'));
    }
    if (!sure && joined && !/[A-Za-z]$/.test(joined[0])) {
      hit = readWord(t, end + joined[0].length);
      if (hit) sure = judge(t, hit, 'says');
    }
    const gap = /^[ \n]{1,3}/.exec(rest);
    if (!sure && gap) {
      hit = readWord(t, end + gap[0].length);
      if (hit) sure = judge(t, hit, 'bare');
    }
    if (!sure) {
      // "Hunter2 is my gmail password", "Hunter2 mera password hai"
      const before = esc(t, m.index - 110, m.index);
      const b = new RegExp(`(?:^|\\s)["'\`]?(\\S{3,64}?)["'\`]?\\s+(?:(?:is|was|=|hai|है)\\s+)?${MINE}(?:\\s+[A-Za-z\\u0900-\\u097F]+){0,3}?\\s+$`, 'i').exec(before);
      const v = b?.[1];
      if (b && v && !/[.!?।,:;]$/.test(v) && hasSecretShape(v) && !/^\d{1,3}$/.test(v) && !/@[\w-]+\.\w/.test(v)) {
        const start = m.index - before.length + b.index + b[0].indexOf(v);
        hit = { value: v, start, end: start + v.length, quoted: false };
        sure = judge(t, hit, 'bare');
      }
    }
    if (!sure) {
      // "password bhool gaya, Rahul@123 try kiya": a word with letters, digits and a symbol, later in the sentence.
      const far = /^[^\n!?।]{1,50}?\s(?=\S{0,40}\d)(?=\S{0,40}\p{L})(?=\S{0,40}[@#$%^&*!])(?!\S{0,60}[/=.(])(\S{5,40})(?=\s|$)/u.exec(rest.split(/[.]\s/)[0]!);
      const v = far && readWord(t, end + far[0].length - far[1]!.length);
      if (v && hasSecretShape(v.value) && !CODE.test(v.value) && !/@[a-z]+$/i.test(v.value)) { hit = v; sure = 0.65; }
    }
    if (!hit || !sure) continue;
    out.push(scan.make('PASSWORD', hit.start, hit.end, sure, source));
    // "my passwords are A1b2 and C3d4"
    for (let n = 0, at = hit.end; n < 8; n++) {
      const join = /^["']?(?:\s*[,/]\s*|\s+)(?:(?:and|aur|or|ya|और|या)\s+)?/.exec(t.slice(at, at + 12))?.[0];
      if (!join || !/[,/]|[a-zऀ-ॿ]/i.test(join)) break;
      const next = readWord(t, at + join.length);
      if (!next || !/\p{L}/u.test(next.value) || !hasSecretShape(next.value) || !judge(t, next, 'bare')) break;
      out.push(scan.make('PASSWORD', next.start, next.end, 0.8, source));
      at = next.end;
    }
  }
  for (const item of credentialItems(t)) {
    const w = readWord(t, item.start);
    if (!w || /@[\w-]+\.\w|^\d{1,2}[/.-]\d|[/\\]/.test(w.value)) continue;
    // "Order id - AB#123" and "PAN - ..." in the same list are not passwords.
    if (scan.labelled(item.start - item.key.length - 6, item.start)) continue;
    const shape = hasSecretShape(w.value);
    const mixed = /\p{L}/u.test(w.value) && /\d/.test(w.value) && /[@#$%^&*!_+=~]/.test(w.value);
    let sure = 0;
    if (!item.underHeading || !item.separated) sure = mixed ? 0.7 : 0;
    else if (shape) sure = /^\d{9,}$/.test(w.value) ? 0 : 0.8;
    else if (judge(t, w, 'says')) sure = 0.6;
    if (sure && judge(t, w, 'says')) out.push(scan.make('PASSWORD', w.start, w.end, sure, source));
  }
  // A password inside a link: "postgres://user:secret@host"
  for (const m of t.matchAll(/:\/\/[^\s:/@]{1,64}:([^\s/@]{1,128})@/g)) {
    const end = m.index + m[0].length - 1;
    if (!CODE.test(m[1]!)) out.push(scan.make('PASSWORD', end - m[1]!.length, end, 0.9, source));
  }
  return out;
}

function pins(scan: Scan, source: string): Detection[] {
  const { t } = scan;
  const out: Detection[] = [];
  for (const m of t.matchAll(new RegExp(PIN_LABEL, 'gi'))) {
    const end = m.index + m[0].length;
    const kind = (m[1] ?? m[2] ?? '').trim();
    // Six digits after a plain "PIN" is usually a postal code: "Pune, PIN 411001".
    const value = kind ? '\\d{4,6}' : '\\d{4}';
    if (!kind && /one[- ]?time[- ]?$/i.test(esc(t, m.index - 9, m.index))) continue;
    const hit = numberAfter(t, end, value) ?? numberBefore(t, m.index, end, '\\d{4,6}');
    if (hit) out.push(scan.make('PASSWORD', hit[0], hit[1], kind ? 0.93 : 0.8, source));
  }
  for (const m of t.matchAll(new RegExp(CVV_LABEL, 'gi'))) {
    const end = m.index + m[0].length;
    const hit = numberAfter(t, end, '\\d{3,4}') ?? numberBefore(t, m.index, end, '\\d{3,4}');
    if (hit) out.push(scan.make('PASSWORD', hit[0], hit[1], 0.93, source));
  }
  return out;
}

export function password(): Detector {
  return scanDetector('core:password', (scan, source) => [...passwords(scan, source), ...pins(scan, source)]);
}
