import { describe, expect, it } from 'vitest';
import { createVault, type Detection, type PiiType } from '../src/index.ts';

const at = (text: string, value: string, type: PiiType, confidence = 0.9): Detection => {
  const start = text.indexOf(value);
  return { type, start, end: start + value.length, value, confidence, source: 'test' };
};
const PAN = 'ABCPE1234F';
function withPan() {
  const v = createVault();
  expect(v.placeholderFor('PAN', PAN)).toBe('[PAN-1]');
  return v;
}

describe('same value, same placeholder', () => {
  it.each<[PiiType, string, string]>([
    ['PHONE', '+91 98765 43210', '9876543210'],
    ['PHONE', '09876543210', '98765-43210'],
    ['PHONE', '(+91) 98765-43210', '0091 9876543210'],
    ['PHONE', '022-23456789', '+91 22 2345 6789'],
    ['PHONE', '९८७६५ ४३२१०', '9876543210'],
    ['AADHAAR', '2345 6789 0124', '२३४५-६७८९-०१२४'],
    ['AADHAAR', 'XXXX XXXX 1234', 'xxxxxxxx1234'],
    ['CARD', '4111 1111 1111 1111', '4111-1111\u00a01111\u200b1111'],
    ['PAN', 'ABCPE1234F', 'abcpe 1234 f'],
    ['IFSC', 'SBIN0001234', 'sbin0001234'],
    ['EMAIL', 'Ravi@Example.com', 'ravi@example.com'],
    ['UPI', 'RAVI@YBL', 'ravi@ybl'],
    ['NAME', 'Tara  Devi', 'tara\ndevi'],
    ['OTP', '482 913', '482913'],
    ['PASSWORD', '४८२१', '4821'],
  ])('%s %s = %s', (type, a, b) => {
    const v = createVault();
    expect(v.placeholderFor(type, a)).toBe(v.placeholderFor(type, b));
    expect(v.entries()).toEqual([{ placeholder: `[${type}-1]`, type, value: a }]);
  });
  it.each<[PiiType, string, string]>([
    ['PASSWORD', 'Secret1', 'secret1'], ['PASSWORD', 'a b1', 'ab1'], ['PHONE', '+1 415 555 0123', '4155550123'], ['ACCOUNT', '00123456789', '123456789'],
  ])('%s %s is not %s', (type, a, b) => {
    const v = createVault();
    expect(v.placeholderFor(type, a)).not.toBe(v.placeholderFor(type, b));
  });
  it('keeps types apart', () => {
    const v = createVault();
    expect([v.placeholderFor('OTP', '482913'), v.placeholderFor('PASSWORD', '482913')]).toEqual(['[OTP-1]', '[PASSWORD-1]']);
  });
});

describe('protect', () => {
  it('gives text, segments and placeholders', () => {
    const text = `PAN ${PAN}, phone 9876543210, PAN ${PAN}`;
    const second = { ...at(text, PAN, 'PAN'), start: text.lastIndexOf(PAN), end: text.length };
    const r = createVault().protect(text, [second, at(text, '9876543210', 'PHONE'), at(text, PAN, 'PAN')]);
    expect(r.text).toBe('PAN [PAN-1], phone [PHONE-1], PAN [PAN-1]');
    expect(r.placeholders).toEqual(['[PAN-1]', '[PHONE-1]']);
    expect(r.segments.map((s) => s.text).join('')).toBe(r.text);
    expect(r.segments[1]).toEqual({ text: '[PAN-1]', placeholder: '[PAN-1]', type: 'PAN' });
  });
  it('avoids numbers the user already typed', () => {
    for (const literal of ['[PAN-1]', '[pan - 1]', 'PAN-1', '［PAN–1］', '\\[PAN-1\\]']) {
      const v = createVault();
      const text = `form ${literal} says ${PAN}`;
      const p = v.protect(text, [at(text, PAN, 'PAN')]);
      expect(p.text).toBe(`form ${literal} says [PAN-2]`);
      expect(v.restore(p.text).text).toBe(text);
    }
  });
  it('remembers those numbers across a snapshot', () => {
    const v = createVault();
    v.protect('literal [PAN-1]', []);
    const copy = createVault(JSON.parse(JSON.stringify(v.snapshot())));
    expect(copy.placeholderFor('PAN', PAN)).toBe('[PAN-2]');
  });
  it('passes our own placeholders through, even under a detection', () => {
    const v = withPan();
    const text = 'Send [PAN-1] to Ravi';
    const p = v.protect(text, [{ type: 'CUSTOM', start: 0, end: text.length, value: text, confidence: 1, source: 'manual' }]);
    expect(p.text).toBe('[CUSTOM-1] [PAN-1] [CUSTOM-2]');
    expect(v.restore(p.text).text).toBe(`Send ${PAN} to Ravi`);
    expect(v.protect(p.text, []).text).toBe(p.text);
    expect(v.protect(p.text, []).placeholders).toEqual(['[CUSTOM-1]', '[PAN-1]', '[CUSTOM-2]']);
  });
  it('copes with overlapping detections', () => {
    const text = 'Flat 12, 9876543210, MG Road';
    const v = createVault();
    const p = v.protect(text, [at(text, text, 'ADDRESS', 0.5), at(text, '9876543210', 'PHONE', 0.99)]);
    expect(p.text).toBe('[ADDRESS-1], [PHONE-1], [ADDRESS-2]');
    expect(v.restore(p.text).text).toBe(text);
  });
  it('refuses detections from another text, without quoting it', () => {
    const wrong = at(`x ${PAN}`, PAN, 'PAN');
    expect(() => createVault().protect('something else entirely', [wrong])).toThrow(/^These private details do not belong to this text\.$/);
  });
});

describe('restore', () => {
  it.each([
    ['[PAN-1]', PAN], ['[pan-1]', PAN], ['[Pan-1]', PAN], ['[ PAN-1 ]', PAN], ['[PAN - 1]', PAN], ['[PAN 1]', PAN], ['[PAN1]', PAN], ['[PAN_1]', PAN],
    ['\\[PAN-1\\]', PAN], ['\\[PAN\\-1\\]', PAN], ['[PAN\\_1]', PAN], ['**[PAN-1]**', `**${PAN}**`], ['`[PAN-1]`', `\`${PAN}\``], ['[**PAN-1**]', `[**${PAN}**]`],
    ['[PAN\u20111]', PAN], ['[PAN–1]', PAN], ['[PAN—1]', PAN], ['［ＰＡＮ－１］', PAN], ['【PAN-1】', PAN], ['[PAN-१]', PAN], ['[PAN\u200b-1]', PAN], ['[PAN\u00a0-\u00a01]', PAN],
    ['[पैन-1]', PAN], ['{PAN-1}', PAN], ['<PAN-1>', PAN], ['(PAN-1)', `(${PAN})`], ['PAN-1', PAN], ['pan-1', PAN], ['**PAN-1**', `**${PAN}**`], ['"PAN-1".', `"${PAN}".`],
    ['[PAN-1', PAN], ['PAN-1]', PAN], ["[PAN-1]'s", `${PAN}'s`], ['[PAN-1][PAN-1]', PAN + PAN], ['[PAN-1, PAN-1]', `[${PAN}, ${PAN}]`], ['C:\\[PAN-1]', `C:\\${PAN}`],
  ])('%s', (said, want) => {
    const r = withPan().restore(`ok ${said} ok`);
    expect(r.text).toBe(`ok ${want} ok`);
    expect(r.restored).toEqual(['[PAN-1]']);
    expect(r.unknown).toEqual([]);
    expect(r.segments.map((s) => s.text).join('')).toBe(r.text);
  });
  it.each(['[PAN-12]', 'PAN-12', 'MYPAN-1', 'X-PAN-1', 'PAN-1-2', 'PAN-1a', 'PAN-1.5', 'PAN 1', 'pan_1', 'PAN1', 'JAPAN-1', 'PAN-1@example.com', 'https://example.com/PAN-1'])('leaves %s alone', (said) => {
    expect(withPan().restore(said).text).toBe(said);
  });
  it('does not mistake [PHONE-1] for [PHONE-12]', () => {
    const v = createVault();
    for (let i = 0; i < 12; i++) v.placeholderFor('PHONE', `98765432${10 + i}`);
    expect(v.restore('[PHONE-12] [PHONE-1] PHONE-11').text).toBe('9876543221 9876543210 9876543220');
  });
  it('lists look-alikes it does not know, and only those', () => {
    const r = withPan().restore('[PAN-1] [PAN-7] [Phone-2] PAN-9 but [1], [Section-2], [Table 3], [NAME], [Name 1], [x-1], arr[0], ISO-9001, covid-19');
    expect(r.unknown).toEqual(['[PAN-7]', '[Phone-2]', 'PAN-9']);
  });
  it('never restores twice, and is safe with replacement patterns', () => {
    const v = createVault();
    for (const value of ['[PAN-1]', "$&$1$$$`$'", '[CUSTOM-1]']) v.placeholderFor('CUSTOM', value);
    v.placeholderFor('PAN', PAN);
    expect(v.restore('[CUSTOM-1] [CUSTOM-2] [CUSTOM-3]').text).toBe("[PAN-1] $&$1$$$`$' [CUSTOM-1]");
  });
  it('puts back the first-seen form', () => {
    const v = createVault();
    v.placeholderFor('PHONE', '+91 98765 43210');
    v.placeholderFor('PHONE', '9876543210');
    expect(v.restore('[PHONE-1]').text).toBe('+91 98765 43210');
  });
});

describe('snapshot and clear', () => {
  it('round-trips', () => {
    const v = withPan();
    v.placeholderFor('PHONE', '9876543210');
    const snap = v.snapshot();
    expect(snap).toEqual({ version: 1, entries: v.entries() });
    const copy = createVault(structuredClone(snap));
    expect(copy.snapshot()).toEqual(snap);
    expect(copy.placeholderFor('PHONE', '+91 9876543210')).toBe('[PHONE-1]');
    expect(copy.placeholderFor('PHONE', '9876543211')).toBe('[PHONE-2]');
    snap.entries[0]!.value = 'changed';
    expect(v.restore('[PAN-1]').text).toBe(PAN);
  });
  it('never reuses a number that is missing from the middle', () => {
    expect(createVault({ version: 1, entries: [{ placeholder: '[PAN-5]', type: 'PAN', value: PAN }] }).placeholderFor('PAN', 'XYZPA9876K')).toBe('[PAN-6]');
  });
  it('rejects a damaged snapshot', () => {
    expect(() => createVault({ version: 1, entries: [{ placeholder: 'x', type: 'PAN', value: PAN }] })).toThrow(/^This saved list/);
  });
  it('clears everything', () => {
    const v = withPan();
    v.clear();
    expect(v.entries()).toEqual([]);
    expect(v.restore('[PAN-1]')).toMatchObject({ text: '[PAN-1]', unknown: ['[PAN-1]'] });
    expect(v.placeholderFor('PAN', 'XYZPA9876K')).toBe('[PAN-1]');
  });
});
