/**
 * Leak detection shared by the website and extension browser tests.
 * `findLeaks` is pure, so a unit test can prove that it catches a planted leak.
 */
import type { BrowserContext } from '@playwright/test';

export interface SeenRequest {
  url: string;
  method: string;
  headers: string;
  body: string;
}

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64').replace(/=+$/, '');

/** Forms in which a value could be hidden inside a request. */
export function disguises(secret: string): string[] {
  const compact = secret.replace(/[\s-]/g, '');
  const out = new Set<string>();
  for (const s of [secret, compact]) {
    out.add(s);
    out.add(encodeURIComponent(s));
    out.add(encodeURIComponent(s).replace(/%20/g, '+'));
    out.add(JSON.stringify(s).slice(1, -1));
    out.add([...s].map((c) => (c.charCodeAt(0) > 127 ? `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}` : c)).join(''));
    // Base64 depends on alignment: drop the characters that neighbours could change.
    for (const pad of ['', 'x', 'xx']) out.add(b64(pad + s).slice(pad ? 4 : 0, -2));
    out.add(Buffer.from(s, 'utf8').toString('hex'));
    out.add([...s].reverse().join(''));
  }
  return [...out].filter((s) => s.length >= 4).map((s) => s.toLowerCase());
}

export interface Leak { secret: string; form: string; url: string; }

export function findLeaks(requests: SeenRequest[], secrets: string[]): Leak[] {
  const leaks: Leak[] = [];
  for (const r of requests) {
    const raw = `${r.url}\n${r.headers}\n${r.body}`.toLowerCase();
    // Also compare with separators removed, so "9999 4105" matches "9999-4105".
    const haystacks = [raw, raw.replace(/[\s-]/g, '')];
    for (const secret of secrets) {
      const form = disguises(secret).find((f) => haystacks.some((h) => h.includes(f)));
      if (form) leaks.push({ secret, form, url: r.url });
    }
  }
  return leaks;
}

/** Records every request and WebSocket frame from every page and worker in the context. Call before opening pages. */
export function recordTraffic(context: BrowserContext): SeenRequest[] {
  const seen: SeenRequest[] = [];
  context.on('request', (r) => {
    seen.push({
      url: r.url(), method: r.method(), headers: JSON.stringify(r.headers()),
      body: r.postDataBuffer()?.toString('utf8') ?? '',
    });
  });
  context.on('page', (p) => p.on('websocket', (ws) => {
    seen.push({ url: ws.url(), method: 'WEBSOCKET', headers: '', body: '' });
    ws.on('framesent', (f) => seen.push({ url: ws.url(), method: 'WEBSOCKET', headers: '', body: String(f.payload) }));
  }));
  return seen;
}
