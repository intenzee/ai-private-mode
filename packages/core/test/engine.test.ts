import { describe, expect, it } from 'vitest';
import { luhn, verhoeff } from '../src/checksums.ts';
import { coreDetectors, createEngine, manualDetections, PII_TYPES, type Detection, type Detector, type PiiType } from '../src/index.ts';
import { resolveOverlaps } from '../src/overlaps.ts';
import { Random } from './random.ts';

const hit = (text: string, value: string, type: PiiType, confidence = 0.9, source = 'test'): Detection => {
  const start = text.indexOf(value);
  return { type, start, end: start + value.length, value, confidence, source };
};
const fixed = (id: string, ...found: unknown[]): Detector => ({ id, detect: () => found as Detection[] });
const brief = (ds: Detection[]) => ds.map((d) => [d.type, d.value]);

describe('checksums', () => {
  it('accepts good numbers and catches every single-digit mistake', () => {
    for (const [ok, good] of [[verhoeff, '234567890124'], [luhn, '4111111111111111']] as const) {
      expect(ok(good)).toBe(true);
      for (let i = 0; i < good.length; i++) for (let d = 0; d < 10; d++) {
        if (String(d) !== good[i]) expect(ok(good.slice(0, i) + d + good.slice(i + 1))).toBe(false);
      }
    }
    expect([verhoeff(''), luhn('')]).toEqual([false, false]);
  });
});

describe('engine failures', () => {
  const text = 'mail user1@example.com now';
  const good = fixed('good', hit(text, 'user1@example.com', 'EMAIL'));
  const ok = hit(text, 'mail', 'NAME');
  it.each<[string, Detector]>([
    ['throws', { id: 'bad', detect: () => { throw new Error(text); } }],
    ['rejects', { id: 'bad', detect: async () => { throw new Error(text); } }],
    ['hangs', { id: 'bad', detect: () => new Promise(() => {}) }],
    ['returns nothing', { id: 'bad', detect: () => undefined as never }],
    ['resolves to junk', { id: 'bad', detect: async () => 'x' as never }],
    ['has a wrong value', fixed('bad', ok, { ...ok, value: 'mali' })],
    ['has offsets out of range', fixed('bad', { ...ok, end: 999 })],
    ['has an empty range', fixed('bad', { ...ok, end: 0, value: '' })],
    ['has a negative start', fixed('bad', { ...ok, start: -1 })],
    ['has a fractional start', fixed('bad', { ...ok, start: 0.5 })],
    ['has an unknown type', fixed('bad', { ...ok, type: 'THING' })],
    ['has a bad confidence', fixed('bad', { ...ok, confidence: NaN })],
    ['has a null item', fixed('bad', null)],
  ])('a detector that %s does not hide the others', async (_what, bad) => {
    const r = await createEngine({ detectors: [bad, good], timeoutMs: 30 }).analyze(text);
    expect(r).toEqual({ ok: false, failed: ['bad'], detections: [hit(text, 'user1@example.com', 'EMAIL')], message: expect.any(String) });
    expect(JSON.stringify({ ...r, detections: [] })).not.toContain('example.com');
  });
  it('waits for a slow detector within the limit', async () => {
    const slow: Detector = { id: 'slow', detect: () => new Promise((r) => { setTimeout(() => r([ok]), 10); }) };
    expect(await createEngine({ detectors: [slow], timeoutMs: 2000 }).analyze(text)).toEqual({ ok: true, detections: [ok] });
  });
});

describe('overlaps', () => {
  const text = 'Flat 12, MG Road, Pune, 9876543210, India';
  const phone = (c: number) => hit(text, '9876543210', 'PHONE', c);
  const address = (c: number) => hit(text, text, 'ADDRESS', c);
  it('keeps a fairly sure address whole', () => expect(brief(resolveOverlaps(text, [phone(0.95), address(0.7)]))).toEqual([['ADDRESS', text]]));
  it('splits an unsure address but hides all of it', () => {
    expect(brief(resolveOverlaps(text, [address(0.5), phone(0.95)]))).toEqual([['ADDRESS', 'Flat 12, MG Road, Pune'], ['PHONE', '9876543210'], ['ADDRESS', 'India']]);
  });
  it('hides both ends of a partial overlap', () => {
    const t = 'Tara Devi Nagar, Pune';
    expect(brief(resolveOverlaps(t, [hit(t, 'Tara Devi', 'NAME', 0.9), hit(t, 'Devi Nagar, Pune', 'ADDRESS', 0.8)]))).toEqual([['NAME', 'Tara'], ['ADDRESS', 'Devi Nagar, Pune']]);
  });
  it('does not depend on order, never overlaps and never exposes anything (random)', () => {
    const r = new Random(11);
    const problems: string[] = [];
    for (let n = 0; n < 500; n++) {
      const t = Array.from({ length: 60 }, () => r.pick([...'abc 123,. -'])).join('');
      const found = Array.from({ length: 1 + r.int(7) }, (_, i): Detection => {
        const start = r.int(55);
        const end = Math.min(60, start + 1 + r.int(20));
        return { type: r.pick(PII_TYPES), start, end, value: t.slice(start, end), confidence: r.int(11) / 10, source: `d${i}` };
      });
      const out = resolveOverlaps(t, found);
      const shuffled = found.map((d) => [r.next(), d] as const).sort((a, b) => a[0] - b[0]).map(([, d]) => d);
      expect(resolveOverlaps(t, shuffled)).toEqual(out);
      const inside = (i: number, ds: Detection[]) => ds.filter((d) => i >= d.start && i < d.end).length;
      for (let i = 0; i < t.length; i++) {
        const times = inside(i, out);
        if (times > 1) problems.push(`overlap in round ${n}`);
        if (/[a-z0-9]/.test(t[i]!) && inside(i, found) && times !== 1) problems.push(`exposed in round ${n}`);
      }
      for (const d of out) if (t.slice(d.start, d.end) !== d.value) problems.push(`wrong offsets in round ${n}`);
    }
    expect(problems).toEqual([]);
  }, 30_000);
  it('leaves placeholders out of detections', async () => {
    const t = 'Name [NAME-1] Kumar';
    const r = await createEngine({ detectors: [fixed('n', hit(t, '[NAME-1] Kumar', 'NAME'))] }).analyze(t);
    expect(brief(r.detections)).toEqual([['NAME', 'Kumar']]);
  });
  it('finds later copies of a value, whole words only', async () => {
    const t = 'pw Tiger77 then Tiger77, not Tiger777 or xTiger77';
    const r = await createEngine({ detectors: [fixed('n', hit(t, 'Tiger77', 'PASSWORD'))] }).analyze(t);
    expect(r.detections.map((d) => d.start)).toEqual([3, 16]);
  });
});

describe('manualDetections', () => {
  const values = (t: string, p: string) => manualDetections(t, p).map((d) => { expect(t.slice(d.start, d.end)).toBe(d.value); return d.value; });
  it.each<[string, string, string[]]>([
    ['Tara and tara, not Tarana', 'Tara', ['Tara', 'tara']],
    ['Tara  Devi, Tara\nDevi, Tara\u00a0Devi, TaraDevi', ' Tara Devi ', ['Tara  Devi', 'Tara\nDevi', 'Tara\u00a0Devi']],
    ['तारा और ताराबाई', 'तारा', ['तारा']],
    ['a.b axb (a.b)', 'a.b', ['a.b', 'a.b']],
    ['cost $5+ and $5+', '$5+', ['$5+', '$5+']],
    ['ref 98765 43210 / 9876543210 / 99876543210', '9876543210', ['98765 43210', '9876543210']],
    ['anything', '   ', []], ['anything', '', []], ['aaaa', 'aa', []], ['(((', '(', ['(', '(', '(']],
  ])('%j, %j', (text, phrase, want) => expect(values(text, phrase)).toEqual(want));
  it('marks them as chosen by the user', () => expect(manualDetections('x Tara', 'Tara')[0]).toEqual({ type: 'CUSTOM', start: 2, end: 6, value: 'Tara', confidence: 1, source: 'manual' }));
});

describe('speed', () => {
  const engine = createEngine({ detectors: coreDetectors() });
  // The best of many runs, so that a busy computer does not fail the test.
  it('takes well under 10 ms for a 1,000-character message', async () => {
    const text = 'My Aadhaar is 2345 6789 0124, phone +91 98765 43210, a/c no 123456789012. mera password Ravi@2020 hai. '.repeat(10).slice(0, 1000);
    let fastest = Infinity;
    for (let i = 0; i < 50; i++) {
      const t0 = performance.now();
      await engine.analyze(text);
      fastest = Math.min(fastest, performance.now() - t0);
    }
    expect(fastest).toBeLessThan(5);
  });
  // Normally 0.02 to 0.3 seconds each. Anything quadratic takes minutes at this size, so the limit can be loose.
  it.each(['a', 'a.', 'a@', '@', 'a@b.', '1', '1 ', '1-', '12-12-', '1234 ', '9876543210 ', 'otp ', 'password ', 'password for a ', 'my pin ', 'account 1 2 ',
    'x', '*', ' ', '\n', '[', '\\[', 'PAN-1', '[PAN-1] ', 'a at b dot ', '://a:b', 'password "', 'पासवर्ड है ', '\u200b', 'order id ', 'code ', 'code 1 ', 'code told 582037 ', 'aadhaar 1 ', 'passwords:\na - b1@\n', 'password - a/a/a/a a, ',
    `passwords:\n${'a/ '.repeat(42)}!\n`])('stays fast on 200 KB of %j', async (unit) => {
    const text = unit.repeat(Math.ceil(200_000 / unit.length));
    const t0 = performance.now();
    await engine.analyze(text);
    manualDetections(text, 'a b');
    expect(performance.now() - t0).toBeLessThan(5000);
  }, 30_000);
});
