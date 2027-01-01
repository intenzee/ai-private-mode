/** PAN and IFSC: fixed patterns of letters and digits. */
import { scanDetector } from '../scan.ts';
import type { Detection, Detector } from '../types.ts';

/** The fourth letter says who holds the PAN: a person, a company and so on. */
const HOLDER = /^[a-z]{3}[pchfatbljg]/i;

/** Letters and digits nobody is given by chance: "ABCDE1234F", "AAAPL1234C", "XXXXX0000X". */
const isPattern = (v: string) => /^(?:abcde|(.)\1\1..|(.)\2{4})(?:1234|(\d)\3{3}).$/i.test(v);
/** One repeated letter and one repeated digit is always a format, such as AAAAA9999A. */
const isBlank = (v: string) => /^(.)\1{4}(\d)\2{3}\1$/i.test(v);

/** A PAN with one character missing, added or mistyped. Only trusted beside the word PAN. */
function nearlyPan(v: string): boolean {
  if (/^(?:[a-z]{4}\d{4}[a-z]|[a-z]{5}\d{3}[a-z]|[a-z]{6}\d{4}[a-z]|[a-z]{5}\d{5}[a-z]|[a-z]{5}\d{4}[a-z]{2})$/i.test(v)) return true;
  // The last letter is missing. "PAN INDIA2024" is not that.
  if (/^[A-Z]{5}\d{4}$/.test(v)) return !/(?:19|20)\d\d$/.test(v);
  // Ten characters with a letter and a digit mixed up, such as O for 0.
  let wrong = 0;
  if (v.length !== 10) return false;
  for (let i = 0; i < 10; i++) if (/\d/.test(v[i]!) !== (i >= 5 && i < 9)) wrong++;
  return wrong === 1;
}

export function pan(): Detector {
  return scanDetector('core:pan', (scan, source) => {
    const out: Detection[] = [];
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9])[A-Za-z]{5}\d{4}[A-Za-z](?![A-Za-z0-9])/g)) {
      const end = m.index + m[0].length;
      const c = scan.context(m.index, end);
      const own = c.kinds.includes('PAN');
      if (isBlank(m[0]) || scan.isForm(m.index, end) || (isPattern(m[0]) && scan.isSample(m.index, end))) continue;
      const upper = m[0] === m[0].toUpperCase();
      const real = HOLDER.test(m[0]);
      if (!own && (c.nearest === 'PRODUCT' || scan.inUrl(m.index))) continue;
      // A wrong fourth letter may be a typo, so only capitals with nothing else to explain them count.
      if (!own && !real && (!upper || c.harmless)) continue;
      out.push(scan.make('PAN', m.index, end, own ? (real ? 0.98 : 0.8) : !real ? 0.6 : upper ? 0.95 : 0.8, source));
    }
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9])[A-Za-z]{3}[A-Za-z0-9]{6,8}(?![A-Za-z0-9])/g)) {
      const end = m.index + m[0].length;
      if (nearlyPan(m[0]) && scan.beside('PAN', m.index, end) && !scan.isForm(m.index, end) && !scan.isSample(m.index, end)) out.push(scan.make('PAN', m.index, end, 0.65, source));
    }
    // A sole trader's GST number contains their own PAN.
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9])\d{2}[A-Z]{3}P[A-Z]\d{4}[A-Z][1-9A-Z]Z[0-9A-Z](?![A-Za-z0-9])/g)) {
      out.push(scan.make('PAN', m.index, m.index + m[0].length, 0.8, source));
    }
    // Spaced out, as on forms: "ABCPE 1234 F" or one letter per box.
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9])[A-Za-z](?:[ .\n-]?[A-Za-z]){4}[ .\n-]{0,2}\d(?:[ .\n-]?\d){3}[ .\n-]{0,2}[A-Za-z](?![A-Za-z0-9])/g)) {
      const plain = m[0].replace(/[^A-Za-z0-9]/g, '');
      if (plain.length === m[0].length || (!HOLDER.test(plain) && plain !== plain.toUpperCase())) continue;
      if (scan.context(m.index, m.index + m[0].length).nearest === 'PAN') out.push(scan.make('PAN', m.index, m.index + m[0].length, 0.85, source));
    }
    return out;
  });
}

const BANKS = new Set((
  'ABHY ACBL AIRP ALLA AMCB ANDB APBL APGB APMC ASBL AUBL AUCB BARB BCBM BDBL BKID BNPA BOFA CBIN CITI CIUB CLBL CNRB COAS CORP COSB CSBK CTBA '
  + 'DBSS DCBL DEUT DLXB DNSB ESAF ESFB ESMF FDRL FINF FINO FSFB GSCB HDFC HPSC HSBC IBKL ICIC IDFB IDIB INDB IOBA IPOS JAKA JIOP JSFB KARB KKBK KVBL '
  + 'KVGB LAVB MAHB MSCI NESF NKGS NSPB ORBC PSIB PUNB PYTM RATN RBIS SBBJ SBHY SBIN SBMY SBTR SCBL SIBL SRCB SURY SVCB SYNB TJSB TMBL UBIN UCBA UJVN USFB UTBI UTIB UTKS VIJB YESB'
).split(' '));

/** "001234", "123456", "000000": digits that only count up or repeat. */
const isCounting = (d: string) => /^(\d)\1{5}$/.test(d) || (/^0*[1-9]\d*$/.test(d) && '123456789'.includes(d.replace(/^0+/, '')) && d.replace(/^0+/, '').length >= 3);

export function ifsc(): Detector {
  return scanDetector('core:ifsc', (scan, source) => {
    const out: Detection[] = [];
    for (const m of scan.t.matchAll(/(?<![A-Za-z0-9])[A-Za-z]{4}[ -]?[0Oo][A-Za-z0-9]{6}(?![A-Za-z0-9])/g)) {
      const plain = m[0].replace(/[ -]/, '').toUpperCase();
      const end = m.index + m[0].length;
      const c = scan.context(m.index, end);
      const own = c.kinds.includes('IFSC');
      if (scan.isForm(m.index, end) || ((/^(?:ABCD|(.)\1{3})0/.test(plain) || (isCounting(plain.slice(5)) && !scan.isMine(m.index))) && scan.isSample(m.index, end))) continue;
      const tidy = plain.length === m[0].length && plain[4] === '0';
      // A bank we know needs no label. Anything else does.
      const known = tidy && BANKS.has(plain.slice(0, 4)) && /\d/.test(plain.slice(5));
      if (!/\d/.test(plain) || (!own && (!known || c.nearest === 'PRODUCT'))) {
        if (!(tidy && /\d{3}/.test(plain.slice(5)) && (c.nearest === 'ACCOUNT' || scan.near(['ACCOUNT'], m.index, end, 40)))) continue;
      }
      out.push(scan.make('IFSC', m.index, end, own ? 0.97 : known ? 0.92 : 0.7, source));
    }
    return out;
  });
}
