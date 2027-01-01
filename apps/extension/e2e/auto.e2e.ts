/** The default: type, press Enter, and everything else happens by itself. */
import { AADHAAR, CHATGPT, CLAUDE, EMAIL, expect, extensionId, GEMINI, PHONE, SITES, test, TEST_BUILD } from './fixtures.ts';

const MESSAGE = `My Aadhaar is ${AADHAAR} and my email is ${EMAIL}. Write a complaint letter.`;
const SAFE = 'My Aadhaar is [AADHAAR-1] and my email is [EMAIL-1]. Write a complaint letter.';

for (const site of SITES) {
  for (const how of ['Enter', 'the send button']) {
    test(`${site.name}: ${how} hides, sends and restores without a card`, async ({ open }) => {
      const c = await open(site, { ask: false });
      await c.type(MESSAGE);
      if (how === 'Enter') await c.page.keyboard.press('Enter'); else await c.page.locator(site.send).click();
      await expect.poll(() => c.posted).toEqual([SAFE]);
      await expect(c.page.locator('.pill.box')).toHaveText(/^2 hidden: /);
      await expect(c.page.locator('.pill.box')).not.toContainText(EMAIL);
      await expect(c.inCard).toContainText(AADHAAR);
      await expect(c.inCard).toContainText(EMAIL);
      await expect(c.page.locator('dialog')).toHaveCount(0);
      // The same person in the next message keeps the same label.
      await c.page.waitForFunction(() => (window as unknown as { __replies?: number }).__replies === 1);
      await c.type(`Now write to ${EMAIL} again`);
      await c.page.keyboard.press('Enter');
      await expect.poll(() => c.posted).toEqual([SAFE, 'Now write to [EMAIL-1] again']);
      const { now } = await c.pageCanRead();
      for (const s of [AADHAAR, EMAIL]) expect(now).not.toContain(s);
      c.expectNoLeak(AADHAAR, EMAIL);
    });
  }

  test(`${site.name}: a paste is hidden before the site sees it, without a card`, async ({ open }) => {
    const c = await open(site, { ask: false });
    await c.paste(`Call me on ${PHONE}\nor write to ${EMAIL}`);
    await c.page.keyboard.press('Enter');
    await expect.poll(() => c.posted).toEqual(['Call me on [PHONE-1]\nor write to [EMAIL-1]']);
    await expect(c.inCard).toContainText(PHONE);
    const { now, heard } = await c.pageCanRead();
    for (const s of [PHONE, EMAIL]) { expect(now).not.toContain(s); expect(heard).not.toContain(s); }
    await expect(c.page.locator('dialog')).toHaveCount(0);
    c.expectNoLeak(PHONE, EMAIL);
  });

  test(`${site.name}: a failed check still holds the message`, async ({ open }) => {
    const c = await open(site, { ask: false });
    await c.page.evaluate(() => { document.documentElement.dataset.pmTest = 'throw'; });
    await c.type(MESSAGE);
    await c.page.keyboard.press('Enter');
    await expect(c.dialog('We could not check this message')).toContainText('It is not protected');
    await c.page.waitForTimeout(300);
    expect(c.posted).toEqual([]);
    c.expectNoLeak(AADHAAR, EMAIL);
  });
}

test('an editor that refuses the safe text stops an automatic send', async ({ open }) => {
  const c = await open(CHATGPT, { ask: false });
  await c.type(`Mail ${EMAIL}`);
  await c.page.evaluate(() => { (window as unknown as { __stubborn: boolean }).__stubborn = true; });
  await c.page.keyboard.press('Enter');
  await expect(c.page.locator('.notice', { hasText: 'Your message was not sent' })).toContainText('not protected');
  await c.page.waitForTimeout(500);
  expect(c.posted).toEqual([]);
  await expect(c.page.locator('.pill.box')).toHaveText('Private box');
  c.expectNoLeak(EMAIL);
});

test('pressing Enter twice sends once', async ({ open }) => {
  const c = await open(CLAUDE, { ask: false });
  await c.type(MESSAGE);
  await c.page.keyboard.press('Enter');
  await c.page.keyboard.press('Enter');
  await expect.poll(() => c.posted).toEqual([SAFE]);
  await c.page.waitForTimeout(500);
  expect(c.posted).toHaveLength(1);
});

test('the switch in the popup brings the card back at once, survives a reload, and is all that is stored', async ({ open }) => {
  const c = await open(GEMINI, { ask: false });
  const popup = await c.context.newPage();
  await popup.goto(`chrome-extension://${extensionId(TEST_BUILD)}/popup.html`);
  const ask = popup.getByLabel('Ask me before each message');
  await expect(ask).toBeEnabled();
  await expect(ask).not.toBeChecked();
  await ask.check();
  await c.page.bringToFront();
  await c.type(MESSAGE);
  await c.page.keyboard.press('Enter');
  await expect(c.review).toBeVisible();
  expect(c.posted).toEqual([]);
  await c.page.reload();
  await expect(c.page.locator('[data-private-mode=layer]')).toHaveCount(1);
  await c.type(MESSAGE);
  await c.page.keyboard.press('Enter');
  await expect(c.review).toBeVisible();
  expect(c.posted).toEqual([]);
  expect(await popup.evaluate(() => chrome.storage.local.get(null))).toEqual({ ask: true });
  await popup.close();
});

test('the shipped build is automatic from the start and stores nothing', async ({ open }) => {
  const c = await open(CHATGPT, { ask: false, shipped: true });
  await c.type(MESSAGE);
  await c.page.keyboard.press('Enter');
  await expect.poll(() => c.posted).toEqual([SAFE]);
  await c.page.screenshot({ path: 'test-results/screenshots/shipped-auto.png' });
  c.expectNoLeak(AADHAAR, EMAIL);
});
