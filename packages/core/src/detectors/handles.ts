/** Email addresses and UPI IDs: everything built around an @ sign. */
import { scanDetector } from '../scan.ts';
import type { Detection, Detector } from '../types.ts';

/** The part after @ in UPI IDs, for the common apps and banks. */
const UPI_HANDLES = new Set((
  'upi ybl ibl axl apl yapl rapl paytm ptyes ptaxis pthdfc ptsbi okaxis okicici okhdfcbank oksbi okbizaxis okbizicici okpayaxis axisbank axisb axis axisgo icici '
  + 'hdfcbank hdfcbankjd payzapp sbi sbin barodampay boi cnrb canarabank centralbank cbin idbi idfc idfcbank idfcfirst idfcnetc indus indusind iob kotak kotak811 kkbk kmb kbl '
  + 'mahb nsdl pnb psb rbl rmhdfcbank sib tjsb uboi ubi unionbank unionbankofindia uco utbi vijb yesbank yesbankltd yespay yesg yespop aubank airtel airtelpaymentsbank '
  + 'allbank andb dbs dcb dcbbank dlb equitas esaf eazypay ezeepay federal finobank freecharge hsbc ikwik imobile indianbank jio jkb jupiteraxis jsb karurvysyabank '
  + 'kvb kvbank lvb myicici naviaxis obc oxymoney pingpay pockets postbank sc scb scbl slice slicepay superyes timecosmos tmb trans uni waaxis wahdfcbank waicici wasbi '
  + 'abfspay abcdicici amazonpay apb bandhan bpaxis cmsidfc csbpay cub digikhata fam fbl fbpe goaxis goog gojek hdfcbk ikwikhdfc inhdfc kphdfc liv mbk niyoicici omni payu '
  + 'pz razorpay razor rzp sbipay seyes shriramhdfcbank spicepay tapicici trbl ucobank utib vmoney yescred yescurie zoicici axiscred credpay ratn mairtel'
).split(' '));

const TLDS = new Set('com in org net co edu gov nic ac res io ai me info biz dev app xyz uk us ca au de fr sg ae online site tech live shop store email cloud'.split(' '));

/** The part of `domain` that is a real mail domain, or ''. "example.com.Please" is a missing space, not a domain. */
function mailDomain(domain: string): string {
  const parts = domain.split('.');
  if (parts.length < 2 || UPI_HANDLES.has(parts[0]!.toLowerCase()) && !TLDS.has(parts[1]!.toLowerCase())) return '';
  for (let i = 1; i < parts.length; i++) {
    const next = parts[i + 1];
    const known = TLDS.has(parts[i]!.toLowerCase());
    if (known && (next === undefined || !/^[a-z]{2,3}$/.test(next) || !TLDS.has(next))) return parts.slice(0, i + 1).join('.');
  }
  return parts.every((p) => /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(p)) && /^[A-Za-z]{2,24}$/.test(parts.at(-1)!) ? domain : '';
}

export function email(): Detector {
  return scanDetector('core:email', (scan, source) => {
    const out: Detection[] = [];
    for (const { start, at, domain, domainStart } of scan.handles()) {
      const mail = mailDomain(domain);
      if (!mail) continue;
      // "git@github.com:team/repo" is an address of code, not of a person.
      if (scan.t.slice(start, at) === 'git') continue;
      out.push(scan.make('EMAIL', start, domainStart + mail.length, 0.97, source));
    }
    // Written out to avoid spam: "ravi at example dot com", "ravi[at]example[dot]com".
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9._+-])[A-Za-z0-9._+-]{2,64}(?: ?[[(]at[\])] ?| at )[A-Za-z0-9-]{2,40}(?: ?[[(]dot[\])] ?| dot )(?:com|in|org|net|co|edu|io)(?![A-Za-z0-9])/gi)) {
      out.push(scan.make('EMAIL', m.index, m.index + m[0].length, 0.85, source));
    }
    // Spaces around the @, which PDFs add, only when a label says it is an email.
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9._+-])[A-Za-z0-9._+-]{2,64}(?: @ ?|@ )[A-Za-z0-9-]{2,40}\.(?:com|co\.in|in|org|net|co|edu|io)(?![A-Za-z0-9])/gi)) {
      if (scan.context(m.index, m.index + m[0].length).nearest === 'EMAIL') out.push(scan.make('EMAIL', m.index, m.index + m[0].length, 0.85, source));
    }
    return out;
  });
}

export function upi(): Detector {
  return scanDetector('core:upi', (scan, source) => {
    const out: Detection[] = [];
    for (const { start, at, domain, domainStart } of scan.handles()) {
      if (at - start < 2 || domainStart !== at + 1 || mailDomain(domain)) continue;
      // A full stop after the ID ends the sentence; it is not part of it.
      const handle = /^[A-Za-z][A-Za-z0-9]{1,63}(?![A-Za-z0-9-])/.exec(domain)?.[0];
      if (!handle) continue;
      const end = domainStart + handle.length;
      if (UPI_HANDLES.has(handle.toLowerCase())) out.push(scan.make('UPI', start, end, 0.95, source));
      else if (scan.context(start, end).nearest === 'UPI') out.push(scan.make('UPI', start, end, 0.75, source));
    }
    for (const m of scan.t.matchAll(/(?:upi(?: ?id)?|vpa|यूपीआई(?: आईडी)?) ?(?:[:=-]|is|hai|है)\s{0,2}([A-Za-z0-9._-]{2,64}(?: @ ?|@ )([A-Za-z][A-Za-z0-9]{1,30}))(?![A-Za-z0-9.-]*[A-Za-z0-9])/gi)) {
      const end = m.index + m[0].length;
      if (UPI_HANDLES.has(m[2]!.toLowerCase())) out.push(scan.make('UPI', end - m[1]!.length, end, 0.85, source));
    }
    return out;
  });
}
