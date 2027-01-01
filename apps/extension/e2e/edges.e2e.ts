/** Warnings, odd pages, chat changes, and the shipped build. */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { AADHAAR, CHATGPT, CLAUDE, EMAIL, expect, extensionId, GEMINI, LIGHT, PHONE, SHIPPED, test, TEST_BUILD, UNKNOWN } from './fixtures.ts';

const notice = (page: Page, title: string) => page.locator('.notice', { hasText: title });
/** A nosy page: searches for words it may guess, then stretches the selection from there and reads it. */
const readOn = (page: Page) => page.evaluate(() => {
  const parts: string[] = [];
  const s = getSelection()!;
  for (const guess of ['Private box', 'Zorblat', 'Shown on your device only', 'Reply with', 'Here is your letter', '@']) {
    s.removeAllRanges();
    (window as unknown as { find(s: string, ...o: boolean[]): boolean }).find(guess, false, false, true, false, true);
    for (const where of ['forward', 'backward']) for (const by of ['word', 'line', 'documentboundary']) {
      s.modify('extend', where, by);
      parts.push(String(s));
    }
    document.execCommand('selectAll');
    parts.push(String(s));
  }
  return parts.join('\n');
});
type SampleWindow = { __stubborn?: boolean; __noSend?: boolean; __history?: string[]; __sent: string[]; __replies?: number };

test('a check that hangs is a failure, and the person can still decide', async ({ open }) => {
  const c = await open(CLAUDE);
  await c.page.evaluate(() => { document.documentElement.dataset.pmTest = 'hang'; });
  await c.type(`Mail ${EMAIL}`);
  await c.page.keyboard.press('Enter');
  const failed = c.dialog('We could not check this message');
  await expect(failed).toContainText('took too long', { timeout: 9000 });
  expect(c.posted).toEqual([]);
  await failed.getByRole('button', { name: 'Send without checking' }).click();
  await expect.poll(() => c.posted).toEqual([`Mail ${EMAIL}`]);
});

test('a failed check holds a paste, and keeps private text out of the message box', async ({ open }) => {
  const c = await open(GEMINI);
  await c.page.evaluate(() => { document.documentElement.dataset.pmTest = 'throw'; });
  await c.paste(`Mail ${EMAIL}`);
  const failed = c.dialog('We could not check this text');
  await failed.getByRole('button', { name: 'Cancel' }).click();
  const { now, heard } = await c.pageCanRead();
  expect(now + heard).not.toContain(EMAIL);
  await c.page.getByRole('button', { name: 'Private box' }).click();
  const box = c.dialog('Private box');
  await box.getByLabel('Write in private').fill(`Mail ${EMAIL}`);
  await expect(box).toContainText('This text is not protected');
  await expect(box.getByRole('button', { name: 'Put in message box' })).toBeDisabled();
});

test('a page it does not recognise gets a clear warning', async ({ open }) => {
  const c = await open(UNKNOWN);
  await expect(notice(c.page, 'Private mode is not protecting this page')).toBeVisible({ timeout: 8000 });
  await expect(c.page.getByRole('button', { name: 'Private box' })).toBeHidden();
  await c.page.screenshot({ path: shot('warning') });
});

test('a missing send button is reported, and Enter is still checked', async ({ open }) => {
  const c = await open(CHATGPT, { init: () => { (window as unknown as SampleWindow).__noSend = true; } });
  await c.type(`Mail ${EMAIL}`);
  await expect(notice(c.page, 'cannot find the send button')).toBeVisible();
  await c.page.keyboard.press('Enter');
  await c.page.waitForTimeout(400);
  await c.review.getByRole('button', { name: 'Hide and send' }).click();
  await expect.poll(() => c.posted).toEqual(['Mail [EMAIL-1]']);
  c.expectNoLeak(EMAIL);
});

test('files, pictures and voice: a warning', async ({ open }) => {
  const c = await open(CLAUDE);
  await c.page.locator('input[type=file]').setInputFiles({ name: 'bill.pdf', mimeType: 'application/pdf', buffer: Buffer.from('made up') });
  const files = notice(c.page, 'Files are not checked');
  await expect(files).toBeVisible();
  await files.getByRole('button', { name: 'OK' }).click();
  await expect(files).toBeHidden();
  await c.box.evaluate((el) => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'photo.png', { type: 'image/png' }));
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(files).toBeVisible();

  const g = await open(GEMINI);
  await g.page.getByRole('button', { name: 'Microphone' }).click();
  await expect(notice(g.page, 'Files are not checked')).toBeVisible();
});

test('an editor that refuses the safe text stops the send', async ({ open }) => {
  const c = await open(CHATGPT);
  await c.type(`Mail ${EMAIL}`);
  await c.page.evaluate(() => { (window as unknown as SampleWindow).__stubborn = true; });
  await c.page.keyboard.press('Enter');
  await c.page.waitForTimeout(400);
  await c.review.getByRole('button', { name: 'Hide and send' }).click();
  await expect(notice(c.page, 'Your message was not sent')).toContainText('not protected');
  await c.page.waitForTimeout(500);
  expect(c.posted).toEqual([]);
  c.expectNoLeak(EMAIL);
});

test('hide extra text by hand, and find it again in the next message', async ({ open }) => {
  const c = await open(LIGHT);
  await c.type(`Mail ${EMAIL} about Project Zorblat. Zorblat is late.`);
  await c.page.keyboard.press('Enter');
  const more = c.review.getByLabel('Hide something else');
  await more.fill('Nothing like this');
  await more.press('Enter');
  await expect(c.review).toContainText('That is not in your message');
  await more.fill('zorblat');
  await c.review.getByRole('button', { name: 'Hide this' }).click();
  await expect(c.review.getByRole('region', { name: 'What the AI will see' })).toHaveText('Mail [EMAIL-1] about Project [CUSTOM-1]. [CUSTOM-1] is late.');
  await c.page.waitForTimeout(400);
  await c.review.getByRole('button', { name: 'Hide and send' }).click();
  await expect.poll(() => c.posted).toEqual(['Mail [EMAIL-1] about Project [CUSTOM-1]. [CUSTOM-1] is late.']);
  await c.type('Is Zorblat safe?');
  await c.page.keyboard.press('Enter');
  await expect(c.review).toContainText('Hidden by you');
});

test('after a reload the old details are gone, and old labels are not used again', async ({ open }) => {
  const c = await open(CHATGPT, {
    path: '/c/old-chat',
    init: () => { (window as unknown as SampleWindow).__history = ['I wrote to [EMAIL-1] for you.']; },
  });
  await expect(c.inCard).toContainText('We do not have the details for [EMAIL-1]');
  await c.type(`Mail ${EMAIL}`);
  await c.page.keyboard.press('Enter');
  await c.page.waitForTimeout(400);
  await c.review.getByRole('button', { name: 'Hide and send' }).click();
  await expect.poll(() => c.posted).toEqual(['Mail [EMAIL-2]']);
  await expect(c.inCard).toContainText(EMAIL);
  await expect(c.card.first().frameLocator('iframe').locator('body')).not.toContainText(EMAIL);
});

test('the site can redraw: our card and our layer come back, and the page stays intact', async ({ open }) => {
  const c = await open(CLAUDE);
  await c.type(`Mail ${EMAIL}`);
  await c.page.keyboard.press('Enter');
  await c.page.waitForTimeout(400);
  await c.review.getByRole('button', { name: 'Hide and send' }).click();
  await c.page.waitForFunction(() => (window as unknown as SampleWindow).__replies === 1);
  await expect(c.inCard).toContainText(EMAIL);
  const before = await c.page.locator('.font-claude-response').innerHTML();
  await c.page.evaluate(() => document.querySelectorAll('[data-private-mode]').forEach((e) => e.remove()));
  await expect(c.inCard).toContainText(EMAIL);
  await expect(c.page.locator('[data-private-mode=layer]')).toHaveCount(1);
  expect(await c.page.locator('.font-claude-response').innerHTML()).toBe(before);
  // If the site takes the review card away, the message is still held, and the next try works.
  await c.type(`Again ${EMAIL}`);
  await c.page.keyboard.press('Enter');
  await expect(c.review).toBeVisible();
  await c.page.evaluate(() => document.querySelector('[data-private-mode=layer]')!.remove());
  await expect(c.review).toBeHidden();
  expect(c.posted).toHaveLength(1);
  await expect(c.page.locator('[data-private-mode=layer]')).toHaveCount(1);
  await c.box.click();
  await c.page.keyboard.press('Enter');
  await expect(c.review).toBeVisible();
});

test('copy gives the full reply, and typing in another box is flagged', async ({ open }) => {
  const c = await open(GEMINI);
  await c.type(`Mail ${EMAIL}`);
  await c.page.keyboard.press('Enter');
  await c.page.waitForTimeout(400);
  await c.review.getByRole('button', { name: 'Hide and send' }).click();
  await c.page.waitForFunction(() => (window as unknown as SampleWindow).__replies === 1);
  await expect(c.inCard).toContainText('Thank you.');
  await c.inCard.getByRole('button', { name: 'Copy' }).click();
  await expect(c.inCard.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await c.page.evaluate(() => navigator.clipboard.readText()))
    .toBe(`Here is your letter.\n\nDear Sir or Madam,\n\nMy details are ${EMAIL}. Please reply soon.\n\nThank you.`);
  await c.inCard.getByRole('button', { name: 'Hide my details' }).click();
  await expect(c.inCard.getByRole('region')).toBeHidden();
  await c.page.evaluate(() => document.querySelector('#thread')!.append(document.createElement('textarea')));
  await c.page.locator('#thread textarea').click();
  await expect(notice(c.page, 'This box is not checked')).toBeVisible();
});

test('text dropped into the box is checked like a paste', async ({ open }) => {
  const c = await open(CHATGPT);
  await c.box.evaluate((el, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    el.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
  }, `Mail ${EMAIL}`);
  await expect(c.pasteReview).toBeVisible();
});

test('the popup says in plain words whether the page is recognised', async ({ open }) => {
  for (const [site, words] of [[CHATGPT, 'Private mode is on for ChatGPT'], [UNKNOWN, 'Not protecting this page']] as const) {
    const c = await open(site);
    if (site === UNKNOWN) await expect(notice(c.page, 'not protecting')).toBeVisible({ timeout: 8000 });
    const popup = await c.context.newPage();
    await popup.goto(`chrome-extension://${extensionId(TEST_BUILD)}/popup.html`);
    await c.page.bringToFront();
    await popup.evaluate(() => location.reload());
    await expect(popup.locator('#state')).toHaveText(words);
    await popup.close();
  }
});

test.describe('the shipped build', () => {
  const read = (f: string) => readFileSync(join(SHIPPED, f), 'utf8');

  test('asks for nothing beyond the three sites', () => {
    const m = JSON.parse(read('manifest.json')) as chrome.runtime.ManifestV3;
    // Only for the "ask me first" choice. Chrome shows no warning for it.
    expect(m.permissions).toEqual(['storage']);
    expect(m.host_permissions).toBeUndefined();
    expect(m.optional_permissions).toBeUndefined();
    expect(m.web_accessible_resources).toBeUndefined();
    expect(m.background).toBeUndefined();
    expect(m.externally_connectable).toBeUndefined();
    expect(m.content_scripts!.flatMap((s) => s.matches)).toEqual(['https://chatgpt.com/*', 'https://gemini.google.com/*', 'https://claude.ai/*']);
    expect(m.content_security_policy!.extension_pages).toContain("connect-src 'none'");
    expect(m.content_security_policy!.extension_pages).not.toMatch(/https?:|\*|unsafe/);
  });

  test('has closed shadow roots and no test code', () => {
    const js = read('content.js');
    expect(js).toContain('mode: "closed"');
    expect(js).not.toMatch(/mode: "open"|pmTest|__PM_TEST__/);
    expect(existsSync(join(SHIPPED, 'content.js.map'))).toBe(false);
  });

  test('works by keyboard alone, and the page cannot look inside', async ({ open }) => {
    const c = await open(CHATGPT, { shipped: true });
    const inside = () => c.page.evaluate(() => {
      const hosts = [...document.querySelectorAll('[data-private-mode]')];
      return { hosts: hosts.length, readable: hosts.filter((h) => h.shadowRoot || h.textContent || h.childNodes.length).length, frames: window.length };
    });
    await c.box.click();
    await c.paste(`Mail ${EMAIL} or ${PHONE}`);
    await c.page.waitForTimeout(800);
    expect(c.posted).toEqual([]);
    await c.page.keyboard.press('ControlOrMeta+A');
    let seen = await c.pageCanRead();
    expect(seen.now + seen.heard).not.toContain(EMAIL);
    await c.page.keyboard.press('Enter');
    await expect(c.box).toContainText('[EMAIL-1]');
    await c.page.keyboard.insertText(` Aadhaar ${AADHAAR}`);
    await c.page.keyboard.press('Enter');
    await c.page.waitForTimeout(800);
    expect(await inside()).toEqual({ hosts: 1, readable: 0, frames: 0 });
    await c.page.screenshot({ path: shot('shipped-review') });
    await c.page.keyboard.press('Enter');
    await expect.poll(() => c.posted).toEqual(['Mail [EMAIL-1] or [PHONE-1] Aadhaar [AADHAAR-1]']);
    await c.page.waitForFunction(() => (window as unknown as SampleWindow).__replies === 1);
    await c.page.waitForTimeout(500);
    expect(await inside()).toEqual({ hosts: 2, readable: 0, frames: 0 });
    seen = await c.pageCanRead();
    const more = await readOn(c.page);
    for (const s of [EMAIL, PHONE, AADHAAR]) { expect(seen.now).not.toContain(s); expect(more).not.toContain(s); }
    await c.page.screenshot({ path: shot('shipped-reply') });
    c.expectNoLeak(EMAIL, PHONE, AADHAAR);
  });
});

test('in the shipped build, the page cannot read the private box while it is in use', async ({ open }) => {
  const c = await open(CLAUDE, { shipped: true });
  await c.page.waitForTimeout(500);
  const frame = (await c.page.locator('fieldset').boundingBox())!;
  await c.page.mouse.click(frame.x + frame.width - 50, frame.y - 22);
  await c.page.waitForTimeout(300);
  await c.page.keyboard.type(`Zorblat ${EMAIL}`);
  await c.page.keyboard.press('ControlOrMeta+A');
  await c.page.waitForTimeout(500);
  await c.page.screenshot({ path: shot('shipped-private-box') });
  const { now, heard } = await c.pageCanRead();
  expect(now + heard).not.toMatch(/zorblat|asha/i);
  expect(await c.page.evaluate(() => [window.length, document.activeElement?.tagName, document.activeElement?.shadowRoot])).toEqual([0, 'DIV', null]);
  expect(await readOn(c.page)).not.toMatch(/asha|What the AI will see/);
});

const shots = join(import.meta.dirname, '..', 'test-results', 'screenshots');
function shot(name: string): string {
  mkdirSync(shots, { recursive: true });
  return join(shots, `${name}.png`);
}

for (const dark of [false, true]) {
  test(`screenshots, ${dark ? 'dark' : 'light'}`, async ({ open }) => {
    const look = dark ? 'dark' : 'light';
    const c = await open(CHATGPT, { dark });
    await c.type(`Hello, I am Ravi Kumar. My Aadhaar is ${AADHAAR} and my phone is ${PHONE}. Email: ${EMAIL}. Write a complaint letter to my bank about a wrong charge.`);
    await c.page.keyboard.press('Enter');
    await c.review.getByRole('checkbox', { name: /Email/ }).uncheck();
    await c.page.waitForTimeout(450);
    await c.page.screenshot({ path: shot(`review-${look}`) });
    await c.review.getByRole('button', { name: 'Hide and send' }).click();
    await c.page.waitForFunction(() => (window as unknown as SampleWindow).__replies === 1);
    await expect(c.inCard).toContainText('Thank you.');
    await c.page.screenshot({ path: shot(`reply-${look}`) });
    await c.page.getByRole('button', { name: 'Private box' }).click();
    const dialog = c.dialog('Private box');
    await dialog.getByLabel('Write in private').fill(`Send the form to ${EMAIL}`);
    await expect(dialog.getByRole('region')).toContainText('[EMAIL-1]');
    await c.page.waitForTimeout(250);
    await c.page.screenshot({ path: shot(`private-box-${look}`) });
  });
}
