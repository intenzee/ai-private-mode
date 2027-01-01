import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';
import { findLeaks, recordTraffic } from '../../../../tests/support/leaks.ts';
import { addPdf, check, DETAILS, MESSAGE, open, paste, placeholder, safeText, tap } from './helpers.ts';
import { makePdf } from './pdf-fixtures.ts';

const secrets = Object.values(DETAILS);
const pdf = makePdf([{ lines: [[50, 780, `My number is ${DETAILS.phone} and my email is ${DETAILS.email}.`]] }], 'made-up-1');

async function wholeVisit(page: Page) {
  await check(page, MESSAGE);
  await tap(page, 'Copy safe text');
  await paste(page, `Dear ${placeholder(await safeText(page), 'NAME')}`);
  await expect(page.locator('#restored')).toContainText(DETAILS.name);
  await tap(page, 'Copy finished reply');
  await tap(page, 'Write another message in this chat');
  await addPdf(page, pdf);
  await page.locator('#pdf-password').fill('made-up-1');
  await tap(page, 'Open PDF');
  await expect(page.locator('#safe')).toContainText('and my email is');
}

test('sends nothing, stores nothing and logs nothing', async ({ page, context }) => {
  const traffic = recordTraffic(context);
  const logs: string[] = [];
  page.on('console', (m) => logs.push(m.text()));
  page.on('pageerror', (e) => logs.push(String(e)));
  await open(page);
  await page.waitForLoadState('networkidle');
  const loaded = traffic.length;
  expect(loaded).toBeGreaterThan(2);
  await wholeVisit(page);
  await page.waitForTimeout(500);

  // The PDF worker starts from memory (blob:). Nothing else may appear.
  expect(traffic.slice(loaded).filter((r) => !r.url.startsWith('blob:'))).toEqual([]);
  expect(findLeaks(traffic, [...secrets, 'made-up-1'])).toEqual([]);
  const origin = new URL(page.url()).origin;
  expect(traffic.filter((r) => !/^(blob|data):/.test(r.url) && new URL(r.url).origin !== origin)).toEqual([]);
  expect(logs).toEqual([]);

  expect(new URL(page.url()).search + new URL(page.url()).hash).toBe('');
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(async () => ({
    local: localStorage.length, session: sessionStorage.length,
    databases: (await indexedDB.databases()).length, caches: (await caches.keys()).length,
    workers: (await navigator.serviceWorker.getRegistrations()).length,
    history: history.state, title: document.title,
  }))).toEqual({ local: 0, session: 0, databases: 0, caches: 0, workers: 0, history: null, title: 'Private mode for AI chats' });
});

test('works with the network switched off after loading, PDFs included', async ({ page, context }) => {
  await open(page);
  await context.setOffline(true);
  await wholeVisit(page);
});

test('the browser blocks a planted attempt to send text out, from the page and from a worker', async ({ page }) => {
  const hits: string[] = [];
  const outside = createServer((req, res) => {
    if (req.url?.includes('secret')) hits.push(req.url);
    res.writeHead(200, { 'Access-Control-Allow-Origin': '*' }).end('ok');
  });
  await new Promise<void>((r) => outside.listen(0, r));
  const url = `http://localhost:${(outside.address() as AddressInfo).port}/?q=secret`;
  try {
    // First prove that the trap works, from a page without our policy.
    await page.goto(new URL('/', url).href);
    await page.evaluate((u) => fetch(u, { mode: 'no-cors' }), url);
    expect(hits).toHaveLength(1);

    await open(page);
    const result = await page.evaluate(async (u) => {
      const attempt = (run: () => Promise<unknown>) => run().then(() => 'sent', () => 'blocked');
      const own = await attempt(() => fetch(location.href));
      const other = await attempt(() => fetch(u, { mode: 'no-cors' }));
      const socket = await attempt(() => new Promise((ok, no) => { const w = new WebSocket(u.replace('http', 'ws')); w.onopen = ok; w.onerror = no; }));
      const picture = await attempt(() => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = no; i.src = u; }));
      navigator.sendBeacon(u, 'secret');
      const form = Object.assign(document.createElement('form'), { action: u, method: 'post' });
      document.body.append(form);
      form.submit();
      const code = `fetch(${JSON.stringify(u)}, { mode: 'no-cors' }).then(() => postMessage('sent'), () => postMessage('blocked'))`;
      const worker = await new Promise((done) => {
        const w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), { type: 'module' });
        w.onerror = () => done('did not start');
        w.onmessage = (e) => done(e.data);
      });
      return { own, other, socket, picture, worker };
    }, url);
    expect(result).toEqual({ own: 'blocked', other: 'blocked', socket: 'blocked', picture: 'blocked', worker: 'blocked' });
    await page.waitForTimeout(500);
    expect(hits).toHaveLength(1);
  } finally {
    outside.close();
  }
});

test('links to AI chats carry no text and no referrer', async ({ page }) => {
  await open(page);
  await check(page, MESSAGE);
  const links = await page.locator('main a').evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href'), rel: a.getAttribute('rel') })));
  expect(links).toEqual(['https://chatgpt.com/', 'https://gemini.google.com/', 'https://claude.ai/'].map((href) => ({ href, rel: 'noreferrer noopener' })));
  const rels = await page.locator('footer a').evaluateAll((as) => as.map((a) => a.getAttribute('rel')));
  expect(new Set(rels)).toEqual(new Set(['noreferrer noopener']));
  await expect(page.locator('meta[name=referrer]')).toHaveAttribute('content', 'no-referrer');
});

test('the privacy page opens from the footer, under the same strict policy', async ({ page }) => {
  await open(page);
  await page.locator('footer').getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
  await expect(page.locator('meta[http-equiv=Content-Security-Policy]')).toHaveAttribute('content', /connect-src 'none'/);
  await expect(page.locator('script')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
