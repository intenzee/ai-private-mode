import { describe, expect, it } from 'vitest';
import type { AnalyzeResult, Detection, Engine, PiiType } from '@pm/kit';
import { combine, createSession, wholeWords } from '../../src/session.ts';

const at = (text: string, value: string, type: PiiType = 'NAME', confidence = 0.9): Detection => {
  const start = text.indexOf(value);
  return { type, start, end: start + value.length, value, confidence, source: 'test' };
};
const engine = (run: (text: string) => AnalyzeResult | Promise<AnalyzeResult>): Engine => ({ analyze: async (t) => run(t) });

describe('combine', () => {
  const text = 'Meet Asha Rao near the old mill today';
  it('keeps the found item and hides what sticks out on both sides', () => {
    const out = combine(text, [at(text, 'Asha Rao')], [at(text, 'Meet Asha Rao near', 'CUSTOM')]);
    expect(out.map((d) => [d.type, d.value])).toEqual([['CUSTOM', 'Meet'], ['NAME', 'Asha Rao'], ['CUSTOM', 'near']]);
    for (const d of out) expect(text.slice(d.start, d.end)).toBe(d.value);
  });
  it('drops manual text inside a found item, and joins overlapping manual text', () => {
    expect(combine(text, [at(text, 'Asha Rao')], [at(text, 'Rao', 'CUSTOM')])).toHaveLength(1);
    const out = combine(text, [], [at(text, 'the old', 'CUSTOM'), at(text, 'old mill', 'CUSTOM')]);
    expect(out.map((d) => d.value)).toEqual(['the old', 'mill']);
  });
});

describe('wholeWords', () => {
  it('widens to whole words and trims spaces', () => {
    const text = 'the old mill, today';
    expect(wholeWords(text, 5, 10)).toBe('old mill');
    expect(wholeWords(text, 3, 8)).toBe('old');
    expect(wholeWords(text, 3, 4)).toBe('');
  });
  it('keeps Hindi vowel signs', () => {
    expect(wholeWords('श्री रवि कुमार जी', 6, 11)).toBe('रवि कुमार');
  });
});

describe('a failed check never gives safe text', () => {
  const text = 'I am Asha Rao';
  const cases: [string, Engine][] = [
    ['ok: false', engine(() => ({ ok: false, detections: [at(text, 'Asha Rao')], failed: ['x'], message: '' }))],
    ['a thrown error', engine(() => { throw new Error('x'); })],
    ['a position that does not match the text', engine(() => ({ ok: true, detections: [{ ...at(text, 'Asha Rao'), start: 4 }] }))],
  ];
  it.each(cases)('%s', async (_name, e) => {
    const s = createSession(e);
    expect(await s.check(text)).toBe('failed');
    expect(s.safe()).toBeNull();
    expect(s.original()).toEqual([]);
  });
  it('ignores a result that arrives after the text was changed', async () => {
    let finish!: (r: AnalyzeResult) => void;
    const s = createSession(engine(() => new Promise((r) => { finish = r; })));
    const running = s.check(text);
    s.invalidate();
    finish({ ok: true, detections: [] });
    expect(await running).toBe('replaced');
    expect(s.safe()).toBeNull();
  });
});

it('remembers words hidden by hand and unticked items for the next message', async () => {
  const s = createSession(engine((t) => ({ ok: true, detections: t.includes('Asha Rao') ? [at(t, 'Asha Rao')] : [] })));
  await s.check('Asha Rao and Bluebird');
  s.setHidden(s.items()[0]!.id, false);
  expect(s.hidePhrase('Bluebird')).toBe('hidden');
  expect(s.safe()!.text).toBe('Asha Rao and [CUSTOM-1]');
  await s.check('Bluebird again, says Asha Rao');
  expect(s.safe()!.text).toBe('[CUSTOM-1] again, says Asha Rao');
  s.clear();
  await s.check('Bluebird again, says Asha Rao');
  expect(s.safe()!.text).toBe('Bluebird again, says [NAME-1]');
});

it('never gives a new detail a label that the user already typed', async () => {
  const s = createSession(engine((t) => ({ ok: true, detections: [at(t, 'Asha Rao')] })));
  await s.check('What does [NAME-1] mean? I am Asha Rao');
  expect(s.items()).toHaveLength(1);
  expect(s.safe()!.text).toBe('What does [NAME-1] mean? I am [NAME-2]');
});
