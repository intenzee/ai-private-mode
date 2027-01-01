import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, chromium, expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { findLeaks, recordTraffic, type SeenRequest } from '../../../tests/support/leaks.ts';

const app = join(import.meta.dirname, '..');
export const SHIPPED = join(app, 'dist');
export const TEST_BUILD = join(app, '.test-build', 'dist');

/** Made-up values. */
export const AADHAAR = '2345 6789 0124';
export const EMAIL = 'asha@example.com';
export const PHONE = '98765 43210';

export interface Site { name: string; url: string; file: string; box: string; send: string; reply: string; chat: RegExp; }
export const SITES: Site[] = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/', file: 'chatgpt.html', box: '#prompt-textarea', send: '[data-testid=send-button]', reply: '.markdown', chat: /\/c\/sample-/ },
  { name: 'ChatGPT light', url: 'https://chatgpt.com/', file: 'chatgpt-light.html', box: '#mobile-composer-prompt', send: 'button[type=submit][aria-label="Send message"]', reply: '.markdown', chat: /\/c\/sample-/ },
  { name: 'Gemini', url: 'https://gemini.google.com/app', file: 'gemini.html', box: '.ql-editor', send: '.send-button', reply: '.markdown', chat: /\/app\/sample-/ },
  { name: 'Claude', url: 'https://claude.ai/new', file: 'claude.html', box: '[data-testid=chat-input]', send: '[aria-label="Send message"]', reply: '.font-claude-response', chat: /\/chat\/sample-/ },
];
export const [CHATGPT, LIGHT, GEMINI, CLAUDE] = SITES as [Site, Site, Site, Site];
/** Newer page designs, which change how replies are marked. */
export const NEW_DESIGNS: Site[] = [
  { ...CHATGPT, name: 'ChatGPT new', file: 'chatgpt-new.html', reply: '[data-markdown-text-style]' },
  { ...GEMINI, name: 'Gemini new', file: 'gemini-react.html', reply: '[data-model-response-turn-id]' },
  { ...CLAUDE, name: 'Claude new', file: 'claude-new.html', reply: '.standard-markdown' },
];
export const UNKNOWN: Site = { ...CHATGPT, name: 'Unrecognised', file: 'unrecognised.html', box: '.brand-new-input' };

/** As strict as the real sites or stricter, so the interface is shown to work under such rules. */
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'self'; require-trusted-types-for 'script'";

/** The fake AI repeats each placeholder with a small change: lower case, added spaces, or split by bold text. */
export function fakeReply(message: string): string {
  const marks = [...new Set(message.match(/\[[A-Z]+-\d+\]/g) ?? [])];
  const changed = marks.map((m, i) => [m.toLowerCase(), m.replace('[', '[ ').replace(']', ' ]'), m.replace('-', '**-**')][i % 3]);
  return `Here is your letter.\n\nDear Sir or Madam,\n\nMy details are ${changed.length ? changed.join(' and ') : 'not given'}. Please reply soon.\n\nThank you.`;
}

export interface Chat {
  context: BrowserContext;
  page: Page;
  site: Site;
  traffic: SeenRequest[];
  /** Messages that reached the fake server. */
  posted: string[];
  box: Locator;
  /** Our interface, visible only in the test build. */
  review: Locator;
  pasteReview: Locator;
  /** The card next to a reply, and what is written in it. */
  card: Locator;
  inCard: Locator;
  /** A card by its title. */
  dialog(title: string): Locator;
  type(text: string): Promise<void>;
  paste(text: string): Promise<void>;
  /** Everything the page's own scripts can read right now: text, fields, attributes, selection, and what its listeners got. */
  pageCanRead(): Promise<{ now: string; heard: string }>;
  expectNoLeak(...secrets: string[]): void;
}

interface Options {
  /** Show the card first. On here by default, although the extension itself starts out automatic. */
  ask?: boolean;
  shipped?: boolean; dark?: boolean; init?: () => void; path?: string; }

interface Browsers { get(dir: string): Promise<{ context: BrowserContext; traffic: SeenRequest[]; popup: Page }>; strays: string[]; }

export const test = base.extend<{ open: (site: Site, options?: Options) => Promise<Chat> }, { browsers: Browsers }>({
  // One browser per worker and build. Each test gets its own page, and the extension keeps nothing between pages.
  browsers: [async ({}, use) => {
    const running = new Map<string, ReturnType<Browsers['get']>>();
    const strays: string[] = [];
    const launch = async (dir: string) => {
      const context = await chromium.launchPersistentContext('', {
        channel: 'chromium',
        headless: true,
        viewport: { width: 1100, height: 820 },
        permissions: ['clipboard-read', 'clipboard-write'],
        // Even a request that slipped past the routes could not leave this computer.
        args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, '--host-resolver-rules=MAP * ~NOTFOUND'],
      });
      const traffic = recordTraffic(context);
      await context.route('**/*', (route) => {
        if (route.request().url().startsWith('chrome-extension:')) return route.continue();
        strays.push(route.request().url());
        return route.abort();
      });
      // Kept open in the background, to change the setting the way the popup does.
      const popup = await context.newPage();
      await popup.goto(`chrome-extension://${extensionId(dir)}/popup.html`);
      return { context, traffic, popup };
    };
    await use({
      strays,
      get(dir) {
        let b = running.get(dir);
        if (!b) running.set(dir, b = launch(dir));
        return b;
      },
    });
    for (const b of running.values()) await (await b).context.close();
  }, { scope: 'worker' }],

  open: async ({ browsers }, use) => {
    const pages: Page[] = [];
    browsers.strays.length = 0;
    await use(async (site, { ask = true, shipped = false, dark = false, init, path } = {}) => {
      const { context, traffic, popup } = await browsers.get(shipped ? SHIPPED : TEST_BUILD);
      await popup.evaluate((on) => (on ? chrome.storage.local.set({ ask: true }) : chrome.storage.local.clear()), ask);
      traffic.length = 0;
      const posted: string[] = [];
      const origin = new URL(site.url).origin;
      const page = await context.newPage();
      pages.push(page);
      await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
      await page.route(`${origin}/**`, async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 });
        if (url.pathname === '/sample-api/conversation') {
          const { message } = request.postDataJSON() as { message: string };
          posted.push(message);
          return route.fulfill({ contentType: 'text/plain; charset=utf-8', body: fakeReply(message) });
        }
        const asset = /^\/sample-assets\/(site\.(?:js|css))$/.exec(url.pathname)?.[1];
        if (asset) return route.fulfill({ path: join(app, 'samples', asset) });
        if (!request.isNavigationRequest()) return route.fallback();
        return route.fulfill({
          contentType: 'text/html; charset=utf-8', headers: { 'content-security-policy': CSP },
          body: readFileSync(join(app, 'samples', site.file), 'utf8'),
        });
      });
      if (init) await page.addInitScript(init);
      await page.goto(path ? origin + path : site.url);
      const box = page.locator(site.box);
      const dialog = (title: string) => page.frameLocator(`dialog iframe[title="${title}"]`).locator('body');
      if (site.file !== 'unrecognised.html') await expect(page.locator('[data-private-mode=layer]')).toHaveCount(1);
      return {
        context, page, site, traffic, posted, box,
        dialog,
        review: dialog('Check before you send'),
        pasteReview: dialog('Check before you paste'),
        card: page.locator('[data-private-mode=reply]'),
        inCard: page.locator('[data-private-mode=reply]').last().frameLocator('iframe').locator('body'),
        async type(text) { await box.click(); await page.keyboard.insertText(text); },
        async paste(text) {
          await page.evaluate((t) => navigator.clipboard.writeText(t), text);
          await box.click();
          await page.keyboard.press('ControlOrMeta+V');
        },
        pageCanRead: () => page.evaluate(() => {
          const parts: string[] = [document.documentElement.outerHTML, document.documentElement.textContent ?? '', String(getSelection()), location.href, document.title];
          for (const f of document.querySelectorAll<HTMLInputElement>('input, textarea')) parts.push(f.value);
          return { now: parts.join('\n'), heard: (window as unknown as { __seen: string[] }).__seen.join('\n') };
        }),
        expectNoLeak(...secrets) { expect(findLeaks(traffic, secrets)).toEqual([]); },
      };
    });
    await Promise.all(pages.map((p) => p.close()));
    expect(browsers.strays, 'requests to anywhere but the sample pages').toEqual([]);
  },
});
export { expect };

/** Chrome derives the id of an unpacked extension from its folder. */
export function extensionId(dir: string): string {
  const hex = createHash('sha256').update(realpathSync(dir)).digest('hex').slice(0, 32);
  return [...hex].map((c) => String.fromCharCode(97 + parseInt(c, 16))).join('');
}
