import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PII_TYPES } from '../packages/core/src/types.ts';
import { buildSplit, digitsOf, luhnOk, toJsonl, verhoeffOk } from './data/build.ts';
import { HELDOUT_SHA256 } from './lib/frozen.ts';

const read = (split: string) => readFileSync(new URL(`./data/${split}.jsonl`, import.meta.url), 'utf8');
const splits = { dev: buildSplit('dev'), heldout: buildSplit('heldout') };
const all = [...splits.dev, ...splits.heldout];

describe('checksums', () => {
  it('matches published examples', () => {
    expect(verhoeffOk('2363')).toBe(true);
    expect(verhoeffOk('2364')).toBe(false);
    expect(luhnOk('79927398713')).toBe(true);
    expect(luhnOk('79927398710')).toBe(false);
  });
});

describe('test data', () => {
  it('matches its hand-written source', () => {
    expect(read('dev')).toBe(toJsonl(splits.dev));
    expect(read('heldout')).toBe(toJsonl(splits.heldout));
  });

  it('has not changed the held-out messages since they were written', () => {
    expect(createHash('sha256').update(read('heldout')).digest('hex')).toBe(HELDOUT_SHA256);
  });

  it('has correct, separate offsets', () => {
    for (const e of all) {
      const spans = [...e.labels, ...e.ignore].sort((a, b) => a.start - b.start);
      spans.forEach((s, i) => { if (i) expect(s.start, e.id).toBeGreaterThanOrEqual(spans[i - 1]!.end); });
      for (const l of e.labels) {
        expect(e.text.slice(l.start, l.end), e.id).toBe(l.value);
        expect(l.value, e.id).toBe(l.value.trim());
      }
    }
  });

  it('has valid ID numbers, except the ones marked as typos', () => {
    for (const e of all) for (const l of e.labels) {
      const where = `${e.id} ${l.value}`;
      const ok = {
        AADHAAR: () => /^[2-9]\d{11}$/.test(digitsOf(l.value)) && verhoeffOk(digitsOf(l.value)),
        // A card's expiry date carries the CARD label too, and has no check digit.
        CARD: () => /^\d{2}\/\d{2}$/.test(l.value) || /^\d{15,16}$/.test(digitsOf(l.value)) && luhnOk(digitsOf(l.value)),
        PAN: () => /^[A-Z]{3}P[A-Z]\d{4}[A-Z]$/i.test(l.value),
        IFSC: () => /^[A-Z]{4}0[A-Z0-9]{6}$/i.test(l.value),
        PHONE: () => /^(?:91|0)?[6-9]\d{9}$|^0\d{10}$/.test(digitsOf(l.value)),
        EMAIL: () => /^[\w.+-]+@(?:[\w-]+\.)*example\.com$/i.test(l.value),
        UPI: () => /^[\w.-]+@[a-z]+$/i.test(l.value),
        ACCOUNT: () => /^\d{9,18}$/.test(digitsOf(l.value)),
      }[l.type as string];
      if (ok) expect(ok(), where).toBe(!l.invalid);
    }
  });

  it('shares no message and no private detail between the two splits', () => {
    const values = (s: 'dev' | 'heldout') => new Set(splits[s].flatMap((e) => e.labels.map((l) => l.value.toLowerCase())));
    const texts = new Set(splits.dev.map((e) => e.text));
    expect([...values('dev')].filter((v) => values('heldout').has(v))).toEqual([]);
    expect(splits.heldout.filter((e) => texts.has(e.text))).toEqual([]);
  });

  it('is large and varied enough', () => {
    expect(all.length).toBeGreaterThanOrEqual(400);
    for (const examples of Object.values(splits)) {
      expect(examples.filter((e) => e.labels.length === 0).length / examples.length).toBeGreaterThanOrEqual(0.3);
      for (const type of PII_TYPES) {
        if (type === 'CUSTOM') continue;
        expect(examples.flatMap((e) => e.labels).filter((l) => l.type === type).length, type).toBeGreaterThanOrEqual(20);
      }
    }
  });
});
