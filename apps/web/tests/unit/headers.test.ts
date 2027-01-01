import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CSP } from '../../vite.config.ts';

const config = JSON.parse(readFileSync(new URL('../../../../vercel.json', import.meta.url), 'utf8')) as
  { headers: { source: string; headers: { key: string; value: string }[] }[] };
const everywhere = new Map(config.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]));

it('the host sends the same security policy as the page, and forbids framing', () => {
  expect(everywhere.get('Content-Security-Policy')).toBe(`${CSP}; frame-ancestors 'none'`);
  expect(CSP).toContain("connect-src 'none'");
});

it('the host never passes on where a visitor came from', () => {
  expect(everywhere.get('Referrer-Policy')).toBe('no-referrer');
});
