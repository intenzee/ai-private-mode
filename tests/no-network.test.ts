import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findLeaks, type SeenRequest } from './support/leaks.ts';

const root = join(import.meta.dirname, '..');
const req = (over: Partial<SeenRequest>): SeenRequest => ({ url: 'https://example.com/', method: 'POST', headers: '{}', body: '', ...over });

describe('the leak detector itself', () => {
  const secret = '2345 6789 0124';
  it.each([
    ['plain', { body: `{"q":"${secret}"}` }],
    ['without spaces', { body: '234567890124' }],
    ['other separators', { body: '2345-6789-0124' }],
    ['in the address', { url: `https://example.com/?q=${encodeURIComponent(secret)}` }],
    ['base64', { body: Buffer.from(`hello ${secret} bye`).toString('base64') }],
    ['hex', { body: Buffer.from(secret).toString('hex') }],
    ['in a header', { headers: JSON.stringify({ 'x-debug': secret }) }],
  ])('catches a planted leak: %s', (_name, over) => {
    expect(findLeaks([req(over)], [secret])).toHaveLength(1);
  });
  it('catches escaped Hindi', () => {
    expect(findLeaks([req({ body: '\\u0930\\u0935\\u093f \\u0915\\u0941\\u092e\\u093e\\u0930' })], ['रवि कुमार'])).toHaveLength(1);
  });
  it('passes a protected message', () => {
    expect(findLeaks([req({ body: 'My Aadhaar is [AADHAAR-1]' })], [secret])).toEqual([]);
  });
});

/** Ways for code to send or persist data. Shipped source must not use them. */
const FORBIDDEN: [RegExp, string][] = [
  [/\bfetch\s*\(/, 'fetch()'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bsendBeacon\b/, 'sendBeacon'],
  [/\bnew\s+(WebSocket|EventSource|WebTransport|RTCPeerConnection)\b/, 'a network socket'],
  [/\bnew\s+Image\s*\(/, 'new Image()'],
  [/\bstorage\s*\.\s*(sync|local)\b/, 'chrome.storage on disk or sync'],
  [/\b(localStorage|sessionStorage|indexedDB)\b/, 'browser storage'],
  [/\bdocument\s*\.\s*cookie\b/, 'cookies'],
  [/\bconsole\s*\.\s*\w+\s*\(/, 'console output'],
];

/**
 * The only storage allowed: the extension's one "ask me first" yes or no, in exactly these words.
 * Any other use of storage, even in these two files, still fails.
 */
const ALLOWED: Record<string, string> = {
  'apps/extension/src/mode.ts': 'chrome.storage.local.get(ASK)',
  'apps/extension/src/popup.ts': 'chrome.storage.local.get(ASK)|chrome.storage.local.set({ [ASK]: box.checked })',
};

const shippedDirs = ['packages/core/src', 'packages/names/src', 'packages/kit/src', 'apps/web/src', 'apps/extension/src'];

describe('shipped source has no way to send or store private text', () => {
  const files = shippedDirs.flatMap((d) =>
    readdirSync(join(root, d), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && /\.(ts|js|html)$/.test(f.name))
      .map((f) => join(f.parentPath, f.name)));
  it('finds source files to check', () => expect(files.length).toBeGreaterThan(5));
  it.each(files.map((f) => [relative(root, f), f]))('%s', (name, file) => {
    let source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    for (const words of ALLOWED[name]?.split('|') ?? []) source = source.replace(words, '');
    expect(FORBIDDEN.filter(([re]) => re.test(source)).map(([, what]) => what)).toEqual([]);
  });
});
