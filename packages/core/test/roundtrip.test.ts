import { describe, expect, it } from 'vitest';
import { coreDetectors, createEngine, createVault, type PiiType } from '../src/index.ts';
import { MAKE, Random } from './random.ts';

const engine = createEngine({ detectors: coreDetectors() });
const LABEL: Partial<Record<PiiType, string[]>> = {
  ACCOUNT: ['account number is ', 'a/c no. ', 'खाता संख्या '], PASSWORD: ['my password is ', 'pwd: ', 'मेरा पासवर्ड '], OTP: ['OTP ', 'otp hai ', 'ओटीपी '],
};
const FILLER = ['Please write a letter.', 'मुझे मदद चाहिए।', 'order no 1234567890 is late,', 'total Rs 12,50,000', '[1]', 'on 12-03-2027', 'kya karu?', 'see [Section-2]', '$& costs $1'];
/** What an AI may do to a placeholder. All of these must still be restored exactly. */
const CHANGES: ((p: string) => string)[] = [
  (p) => p, (p) => p.toLowerCase(), (p) => p.replace('-', ' - '), (p) => p.replace('-', '_'), (p) => p.replace('-', '\u2011'), (p) => p.replace('-', '–'),
  (p) => p.replace('[', '\\[').replace(']', '\\]'), (p) => p.replace('[', '[ ').replace(']', ' ]'), (p) => p.slice(1, -1),
  (p) => p.replace(/\d/g, (d) => String.fromCharCode(0x0966 + Number(d))),
];

describe('random round trips', () => {
  it.each([1, 2, 3, 4, 5])('seed %i', async (seed) => {
    const r = new Random(seed);
    for (let n = 0; n < 200; n++) {
      const vault = createVault();
      const values: string[] = [];
      let text = r.pick(FILLER);
      for (let i = 0; i < 1 + r.int(5); i++) {
        const type = r.pick(Object.keys(MAKE) as PiiType[]);
        const value = MAKE[type]!(r);
        values.push(value);
        text += `${r.pick([' ', '\n', ' - '])}${LABEL[type] ? r.pick(LABEL[type]) : ''}${value}${r.pick(['. ', ', ', '\n', ' । '])}${r.pick(FILLER)}`;
      }
      const a = await engine.analyze(text);
      expect(a.ok).toBe(true);
      const p = vault.protect(text, a.detections);
      for (const v of values) expect(p.text, `seed ${seed}, message ${n}: ${JSON.stringify(text)}`).not.toContain(v);
      for (const d of a.detections) if (d.value.length >= 4) expect(p.text).not.toContain(d.value);

      // Values are random, so each has one form and restoring gives the exact original.
      const back = vault.restore(p.text);
      expect(back.text).toBe(text);
      expect(back.unknown).toEqual([]);

      const reply = p.segments.map((s) => (s.placeholder ? r.pick(CHANGES)(s.text) : s.text)).join('');
      expect(vault.restore(reply).text).toBe(text);

      // Protecting safe text again changes nothing.
      const again = await engine.analyze(p.text);
      expect(vault.protect(p.text, again.detections).text).toBe(p.text);
      // A saved copy behaves the same.
      expect(createVault(vault.snapshot()).restore(p.text).text).toBe(text);
    }
  }, 30_000);
});
