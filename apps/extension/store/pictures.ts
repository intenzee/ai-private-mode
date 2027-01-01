/** The real extension on a plain sample chat, with made-up details, framed for the Chrome Web Store. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CHATGPT, expect, extensionId, test, TEST_BUILD, type Chat } from '../e2e/fixtures.ts';

const MESSAGE = 'I am Asha Verma. My phone is 98765 43210 and my email is asha@example.com. Write a short letter to my bank about a wrong charge.';
const REPLY = 'Dear Sir or Madam,\n\nI found a charge on my account that I did not make. Please look into it and refund the amount.\n\nYou can reach me on [PHONE-1] or [EMAIL-1].\n\nYours faithfully,\n[NAME-1]';
const LOOK = 'body{margin:0;background:#dceee8;color:#14251f;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center}h1{font-size:44px;letter-spacing:-.02em;margin:34px 0 26px;line-height:1.15;text-align:center}img{border-radius:16px;box-shadow:0 14px 44px #14251f33;display:block}';
const svg = readFileSync(join(import.meta.dirname, '../icons/icon.svg'), 'utf8');

async function frame(c: Chat, file: string, title: string, shot: Buffer) {
  const p = await c.context.newPage();
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.setContent(`<style>${LOOK}</style><h1>${title}</h1><img src="data:image/png;base64,${shot.toString('base64')}">`);
  await p.locator('img').evaluate((i: HTMLImageElement) => i.decode());
  await p.screenshot({ path: join(import.meta.dirname, file) });
  await p.close();
}
async function chat(c: Chat, height = 650) {
  await c.page.setViewportSize({ width: 1060, height });
  await c.page.route('**/sample-api/conversation', (r) => r.fulfill({ contentType: 'text/plain; charset=utf-8', body: REPLY }));
  await c.page.evaluate(() => { document.querySelector('nav')!.style.display = 'none'; });
}

test('hidden on the way out, shown in the reply', async ({ open }) => {
  const c = await open(CHATGPT, { ask: false });
  await chat(c, 900);
  await c.type(MESSAGE);
  await c.page.keyboard.press('Enter');
  await c.page.waitForFunction(() => (window as unknown as { __replies?: number }).__replies === 1);
  await expect(c.inCard).toContainText('Asha Verma');
  await c.page.waitForTimeout(400);
  await frame(c, 'screenshot-1.png', 'The AI gets labels. You see your real details.', await c.page.screenshot({ clip: { x: 0, y: 0, width: 1060, height: 660 } }));
});

test('ask first', async ({ open }) => {
  const c = await open(CHATGPT);
  await chat(c);
  await c.type(MESSAGE);
  await c.page.keyboard.press('Enter');
  await expect(c.review).toContainText('Asha Verma');
  await c.page.waitForTimeout(400);
  await frame(c, 'screenshot-2.png', 'Want to check first? Turn on “Ask me”', await c.page.screenshot());
});

test('private box', async ({ open }) => {
  const c = await open(CHATGPT);
  await chat(c);
  await c.page.getByRole('button', { name: 'Private box' }).click();
  const box = c.dialog('Private box');
  await box.getByLabel('Write in private').fill('I am Asha Verma and my phone is 98765 43210.');
  await expect(box.getByRole('region')).toContainText('[PHONE-1]');
  await c.page.waitForTimeout(400);
  await frame(c, 'screenshot-3.png', 'A private box to write in first', await c.page.screenshot());
});

test('icon and promo tile', async ({ open }) => {
  const c = await open(CHATGPT);
  expect(extensionId(TEST_BUILD)).toHaveLength(32);
  const p = await c.context.newPage();
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  // Google asks for 96 px of artwork with 16 px of clear space around it. The drawing has some space of its own.
  await p.setViewportSize({ width: 128, height: 128 });
  await p.setContent(`<style>body{margin:9px}img{width:110px;height:110px;display:block}</style><img src="${src}">`);
  await p.screenshot({ path: join(import.meta.dirname, '../icons/128.png'), omitBackground: true });
  await p.setViewportSize({ width: 440, height: 280 });
  await p.setContent(`<style>body{margin:0;height:280px;background:#1d6a58;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;font:700 30px system-ui}span{padding:8px 16px;border-radius:10px;background:#ffdf5e;color:#16202c}b{padding:8px 16px;border-radius:10px;background:#0e2b24;color:#fff}div{display:flex;gap:14px;align-items:center;color:#fff}img{width:92px;filter:drop-shadow(0 0 1px #fff)}</style><img src="${src}"><div><span>Asha</span>→<b>[NAME-1]</b></div>`);
  await p.screenshot({ path: join(import.meta.dirname, 'promo-440x280.png') });
  await p.close();
});
