import type { Detection, Engine } from '@pm/kit';
import { describe, expect, it } from 'vitest';
import { createInspector, occurrences, piecesToHide, stillShowing, toItems } from '../src/hide.ts';
import { Session } from '../src/session.ts';

const find = (text: string, value: string, type: Detection['type']): Detection => {
  const start = text.indexOf(value);
  return { type, start, end: start + value.length, value, confidence: 0.9, source: 'test' };
};
const apply = (text: string, pieces: Detection[]) => new Session().preview(text, pieces).text;

describe('what gets hidden', () => {
  it('hides every appearance of a ticked value, in any spacing', () => {
    const text = 'Aadhaar 2345 6789 0124, again 234567890124, and 2345-6789-0124.';
    const found = [find(text, '2345 6789 0124', 'AADHAAR')];
    const key = new Session().matcher();
    const items = toItems(found, key);
    const safe = apply(text, piecesToHide(text, found, key, items));
    expect(safe).toBe('Aadhaar [AADHAAR-1], again [AADHAAR-1], and [AADHAAR-1].');
    expect(stillShowing(safe, items)).toEqual([]);
    expect(stillShowing(text, items)).toHaveLength(1);
  });
  it('treats a phone number with and without +91 as one item', () => {
    const text = 'Call +91 98765 43210 or 98765 43210';
    const found = [find(text, '+91 98765 43210', 'PHONE'), { ...find(text, '98765 43210', 'PHONE'), start: 24, end: 35 }];
    const items = toItems(found, new Session().matcher());
    expect(items).toHaveLength(1);
    expect(items[0]!.times).toBe(2);
  });
  it('leaves unticked values alone', () => {
    const text = 'asha@example.com and ravi@example.com';
    const found = [find(text, 'asha@example.com', 'EMAIL'), find(text, 'ravi@example.com', 'EMAIL')];
    const key = new Session().matcher();
    const items = toItems(found, key);
    items[1]!.on = false;
    expect(apply(text, piecesToHide(text, found, key, items))).toBe('[EMAIL-1] and ravi@example.com');
  });
  it('joins hand-picked text that half covers a finding, so no part is left', () => {
    const text = 'Meet Asha Verma Mehta today';
    const found = [find(text, 'Asha Verma', 'NAME'), find(text, 'Verma Mehta', 'CUSTOM')];
    const key = new Session().matcher();
    expect(apply(text, piecesToHide(text, found, key, toItems(found, key)))).toBe('Meet [CUSTOM-1] today');
  });
  it('finds a long number inside a longer one', () => {
    expect(occurrences('x1234567890124', '234567890124', 'AADHAAR')).toHaveLength(1);
  });
});

describe('the check', () => {
  const engine = (analyze: Engine['analyze']) => createInspector(new Session(), { analyze });
  it('reports a crash, a partial result and a hang as failures', async () => {
    expect(await engine(() => { throw new Error('x'); })('a')).toMatchObject({ ok: false });
    expect(await engine(async () => ({ ok: false, detections: [], failed: ['x'], message: '' }))('a')).toMatchObject({ ok: false });
    expect(await engine(() => new Promise(() => {}))('a')).toMatchObject({ ok: false, message: 'The check took too long.' });
  });
  it('looks again for values hidden earlier in the chat, and leaves placeholders alone', async () => {
    const session = new Session();
    session.protect('Zorblat', [find('Zorblat', 'Zorblat', 'CUSTOM')]);
    const inspect = createInspector(session, { analyze: async (t) => ({ ok: true, detections: [find(t, 'CUSTOM', 'NAME')] }) });
    const r = await inspect('Tell zorblat about [CUSTOM-1]');
    expect(r.ok && r.detections.map((d) => d.value)).toEqual(['zorblat']);
  });
});
