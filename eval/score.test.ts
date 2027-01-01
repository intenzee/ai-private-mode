import { describe, expect, it } from 'vitest';
import type { Detection, PiiType } from '../packages/core/src/types.ts';
import { parseSource } from './data/build.ts';
import type { Example } from './lib/format.ts';
import { rate } from './lib/report.ts';
import { parseJsonl } from './run.ts';
import { outcomeOf, score, wilson } from './lib/score.ts';

const message = (body: string): Example => parseSource(`### en | test\n${body}`, 'dev', 't')[0]!;
const flag = (e: Example, type: PiiType, value: string): Detection => {
  const start = e.text.indexOf(value);
  if (start < 0) throw new Error('not in text');
  return { type, start, end: start + value.length, value, confidence: 1, source: 'test' };
};

describe('wilson', () => {
  it('matches known values', () => {
    const r = wilson(18, 20);
    expect(r.value).toBe(0.9);
    expect(r.low).toBeCloseTo(0.699, 3);
    expect(r.high).toBeCloseTo(0.972, 3);
    expect(wilson(20, 20).low).toBeCloseTo(0.839, 3);
    expect(wilson(20, 20).high).toBe(1);
  });
  it('says nothing when there is nothing to count', () => {
    expect(wilson(0, 0).value).toBeNull();
    expect(rate(wilson(0, 0))).toBe('-');
  });
});

describe('outcomeOf', () => {
  const text = 'call Ravi Kumar now';
  const label = { start: 5, end: 15 };
  it('ignores spaces but needs every other character', () => {
    expect(outcomeOf(text, label, [{ start: 5, end: 9 }, { start: 10, end: 15 }])).toBe('hidden');
    expect(outcomeOf(text, label, [{ start: 0, end: 19 }])).toBe('hidden');
    expect(outcomeOf(text, label, [{ start: 5, end: 14 }])).toBe('partly');
    expect(outcomeOf(text, label, [{ start: 0, end: 5 }])).toBe('missed');
    expect(outcomeOf(text, label, [])).toBe('missed');
  });
});

describe('score', () => {
  it('counts hidden, partly hidden, missed and right type', () => {
    const e = message('{{NAME|Ravi Kumar}} and {{NAME|Asha}} on {{PHONE|9876543210}} or {{PHONE|9876500000}}');
    const { score: s, misses } = score([{
      example: e,
      detections: [flag(e, 'NAME', 'Ravi'), flag(e, 'ACCOUNT', '9876543210'), flag(e, 'PHONE', '9876500000')],
    }]);
    expect(s.types.NAME).toMatchObject({ labelled: 2, hidden: 0, partly: 1, missed: 1, rightType: 0, wrongFlags: 0 });
    expect(s.types.PHONE).toMatchObject({ labelled: 2, hidden: 2, rightType: 1 });
    expect(s.all).toMatchObject({ labelled: 4, hidden: 2, partly: 1, missed: 1, rightType: 1 });
    expect(s.fullyProtected).toMatchObject({ hits: 0, total: 1 });
    expect(misses.map((m) => m.outcome)).toEqual(['partly', 'missed']);
  });

  it('counts a detection as wrong only when it touches no label', () => {
    const e = message('order 4591220311 for {{NAME|Ravi}}');
    const { score: s } = score([{ example: e, detections: [flag(e, 'ACCOUNT', '4591220311'), flag(e, 'NAME', 'for Ravi')] }]);
    expect(s.types.ACCOUNT).toMatchObject({ labelled: 0, wrongFlags: 1 });
    expect(s.types.ACCOUNT?.precision.value).toBe(0);
    expect(s.types.NAME?.precision.value).toBe(1);
    expect(s.extraHidden.hits).toBe('4591220311for'.length);
  });

  it('leaves ignored text out of everything', () => {
    const e = message('UAN {{~|100948271635}}');
    const { score: s } = score([{ example: e, detections: [flag(e, 'AADHAAR', '100948271635')] }]);
    expect(s.all).toMatchObject({ labelled: 0, wrongFlags: 0 });
    expect(s.harmlessFlagged).toMatchObject({ hits: 0, total: 1 });
    expect(s.extraHidden.hits).toBe(0);
  });

  it('counts a harmless message once, however many wrong flags it has', () => {
    const e = message('compare Tata and Birla');
    const { score: s } = score([
      { example: e, detections: [flag(e, 'NAME', 'Tata'), flag(e, 'NAME', 'Birla')] },
      { example: e, detections: [], failed: true },
    ]);
    expect(s.harmlessFlagged).toMatchObject({ hits: 1, total: 2 });
    expect(s.failed).toBe(1);
  });
});

describe('the message format', () => {
  it('keeps titles outside a name label and fills check digits', () => {
    const e = message('Dear {{NAME|Mr. Bhaskar}}, {{CARD|7992739871?}} {{PAN!|ABC}}');
    expect(e.text).toBe('Dear Mr. Bhaskar, 79927398713 ABC');
    expect(e.labels.map((l) => l.value)).toEqual(['Bhaskar', '79927398713', 'ABC']);
    expect(e.labels[2]?.invalid).toBe(true);
  });
  it('rejects a label that does not match its text', () => {
    const e = message('hi {{NAME|Asha}}');
    expect(parseJsonl(JSON.stringify(e))).toEqual([e]);
    expect(() => parseJsonl(JSON.stringify({ ...e, text: 'hello Asha' }))).toThrow();
  });
});
