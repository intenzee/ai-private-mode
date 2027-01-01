/** Seeded random helpers and made-up values for tests. */
import { luhn, verhoeff } from '../src/checksums.ts';
import type { PiiType } from '../src/index.ts';

export class Random {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  }
  int(n: number): number { return Math.floor(this.next() * n); }
  pick<T>(list: readonly T[]): T { return list[this.int(list.length)]!; }
  digits(n: number): string { return Array.from({ length: n }, () => this.int(10)).join(''); }
  letters(n: number): string { return Array.from({ length: n }, () => String.fromCharCode(65 + this.int(26))).join(''); }
}

const complete = (base: string, ok: (s: string) => boolean) => [...'0123456789'].map((d) => base + d).find(ok)!;
const fours = (s: string, sep: string) => s.match(/.{1,4}/g)!.join(sep);

export const MAKE: Partial<Record<PiiType, (r: Random) => string>> = {
  AADHAAR: (r) => fours(complete(r.pick([...'23456789']) + r.digits(10), verhoeff), r.pick(['', ' ', '-', '.', '\u00a0'])),
  CARD: (r) => fours(complete(r.pick(['4', '51', '60', '65']).padEnd(2, '5') + r.digits(13), luhn), r.pick(['', ' ', '-'])),
  PAN: (r) => r.letters(3) + r.pick([...'PCHF']) + r.letters(1) + r.digits(4) + r.letters(1),
  PHONE: (r) => r.pick(['', '+91 ', '+91-', '91 ', '0']) + r.pick([...'6789']) + r.digits(4) + r.pick(['', ' ']) + r.digits(5),
  UPI: (r) => `${r.pick(['tara', 'meena.k', 'shop_1'])}${r.digits(3)}@${r.pick(['okaxis', 'ybl', 'paytm', 'oksbi', 'upi'])}`,
  EMAIL: (r) => `user${r.digits(4)}@${r.pick(['example.com', 'mail.example.com', 'example.co.in'])}`,
  IFSC: (r) => `${r.pick(['SBIN', 'HDFC', 'ICIC', 'PUNB'])}0${r.digits(6)}`,
  ACCOUNT: (r) => `1${r.digits(8 + r.int(9))}`,
  PASSWORD: (r) => `${r.letters(2)}${r.letters(3).toLowerCase()}${r.pick(['@', '#', '$&', '$1', '!'])}${r.digits(3)}`,
  OTP: (r) => `${1 + r.int(9)}${r.digits(5)}`,
};
