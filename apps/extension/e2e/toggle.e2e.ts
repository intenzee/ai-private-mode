/** Turning hiding off for one chat. */
import { CHATGPT, CLAUDE, EMAIL, expect, extensionId, GEMINI, PHONE, SITES, test, TEST_BUILD, type Chat } from './fixtures.ts';

const sw = (c: Chat) => c.page.getByRole('switch', { name: 'Hide private details in this chat' });
const say = async (c: Chat, text: string) => { await c.type(text); await c.page.keyboard.press('Enter'); };
const answered = (c: Chat, n: number) => c.page.waitForFunction((k) => (window as unknown as { __replies?: number }).__replies === k, n);

for (const site of SITES) {
  test(`${site.name}: off sends as typed, stays off in this chat, and a new chat is on again`, async ({ open }) => {
    const c = await open(site, { ask: false });
    await expect(sw(c)).toBeChecked();
    await sw(c).click();
    await expect(sw(c)).not.toBeChecked();
    await expect(c.page.getByRole('button', { name: 'Private box' })).toBeHidden();
    await say(c, `Mail ${EMAIL}`);
    await expect.poll(() => c.posted).toEqual([`Mail ${EMAIL}`]);
    // The new chat now gets its own address. It is still the same chat.
    await expect(c.page).toHaveURL(site.chat);
    await answered(c, 1);
    await c.page.waitForTimeout(1200);
    await expect(sw(c)).not.toBeChecked();
    await c.type(`Or ${PHONE}`);
    await c.page.locator(site.send).click();
    await expect.poll(() => c.posted).toEqual([`Mail ${EMAIL}`, `Or ${PHONE}`]);
    await answered(c, 2);
    await expect(c.page.locator('dialog')).toHaveCount(0);

    await c.page.getByRole('button', { name: 'New chat' }).click();
    await expect(sw(c)).toBeChecked();
    await say(c, `Mail ${EMAIL}`);
    await expect.poll(() => c.posted).toHaveLength(3);
    expect(c.posted[2]).toBe('Mail [EMAIL-1]');
  });
}

test('turned on again, the same chat hides again, and earlier details still show while it is off', async ({ open }) => {
  const c = await open(CHATGPT, { ask: false });
  await say(c, `Mail ${EMAIL}`);
  await answered(c, 1);
  await expect(c.inCard).toContainText(EMAIL);
  await sw(c).click();
  await c.page.waitForTimeout(1200);
  await expect(c.inCard).toContainText(EMAIL);
  await c.paste(`Call ${PHONE}`);
  await expect(c.box).toContainText(PHONE);
  // Typed while off, sent while on: it is checked.
  await sw(c).click();
  await c.box.click();
  await c.page.keyboard.press('Enter');
  await expect.poll(() => c.posted).toEqual(['Mail [EMAIL-1]', 'Call [PHONE-1]']);
  c.expectNoLeak(EMAIL, PHONE);
});

test('one chat off does not touch another, and both are remembered while the tab is open', async ({ open }) => {
  const c = await open(CLAUDE, { ask: false });
  await sw(c).click();
  await say(c, 'Hello there');
  await expect(c.page).toHaveURL(CLAUDE.chat);
  const first = new URL(c.page.url()).pathname;
  await c.page.evaluate(() => history.pushState({}, '', '/chat/sample-other'));
  await expect(sw(c)).toBeChecked();
  await c.page.evaluate((p) => history.pushState({}, '', p), first);
  await expect(sw(c)).not.toBeChecked();
  await c.page.reload();
  await expect(sw(c)).toBeChecked();
});

test('off means no warnings about files or other boxes', async ({ open }) => {
  const c = await open(GEMINI, { ask: false });
  await sw(c).click();
  await c.page.getByRole('button', { name: 'Microphone' }).click();
  await c.page.evaluate(() => document.querySelector('#thread')!.append(document.createElement('textarea')));
  await c.page.locator('#thread textarea').click();
  await c.page.waitForTimeout(500);
  await expect(c.page.locator('.notice')).toHaveCount(0);
});

test('the popup has the same switch, and it is not stored', async ({ open }) => {
  const c = await open(GEMINI, { ask: false });
  const popup = await c.context.newPage();
  await popup.setViewportSize({ width: 332, height: 420 });
  await popup.goto(`chrome-extension://${extensionId(TEST_BUILD)}/popup.html`);
  await c.page.bringToFront();
  await popup.evaluate(() => location.reload());
  const here = popup.getByLabel('Hide details in this chat');
  await expect(popup.locator('#state')).toHaveText('Private mode is on for Gemini');
  await expect(here).toBeChecked();
  await here.evaluate((el: HTMLInputElement) => el.click());
  await expect(popup.locator('#state')).toHaveText('Turned off in this chat');
  await expect(sw(c)).not.toBeChecked();
  await popup.screenshot({ path: 'test-results/screenshots/popup-off.png' });
  await c.page.screenshot({ path: 'test-results/screenshots/off.png' });
  await here.evaluate((el: HTMLInputElement) => el.click());
  await expect(sw(c)).toBeChecked();
  await c.page.screenshot({ path: 'test-results/screenshots/on.png' });
  expect(await popup.evaluate(() => chrome.storage.local.get(null))).toEqual({});
  await popup.close();
});
