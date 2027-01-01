/** Warnings have to be seen once, not fought with. */
import { CHATGPT, CLAUDE, expect, test, UNKNOWN, type Site } from './fixtures.ts';

const TITLE = 'Private mode is not protecting this page';

test('OK closes the warning for good, until another page is opened', async ({ open }) => {
  const c = await open(UNKNOWN);
  const warning = c.page.locator('.notice', { hasText: TITLE });
  await expect(warning).toBeVisible({ timeout: 8000 });
  await warning.getByRole('button', { name: 'OK' }).click();
  await expect(warning).toBeHidden();
  // Long enough for several of the regular looks at the page, with changes on it too.
  await c.page.evaluate(() => document.body.append('something new'));
  await c.page.waitForTimeout(4000);
  await expect(warning).toBeHidden();
  await c.page.evaluate(() => history.pushState({}, '', '/c/another-chat'));
  await expect(warning).toBeVisible({ timeout: 8000 });
});

test('a page without a chat gets no warning, unless the person starts writing there', async ({ open }) => {
  const artifacts: Site = { ...CLAUDE, file: 'unrecognised.html', box: UNKNOWN.box };
  const c = await open(artifacts, { path: '/artifacts' });
  const warning = c.page.locator('.notice', { hasText: TITLE });
  await c.page.waitForTimeout(4500);
  await expect(warning).toBeHidden();
  await c.box.click();
  await expect(warning).toBeVisible();
  await warning.getByRole('button', { name: 'OK' }).click();
  await c.page.waitForTimeout(1500);
  await c.box.click();
  await expect(warning).toBeHidden();
});

test('the send button warning also stays closed', async ({ open }) => {
  const c = await open(CHATGPT, { init: () => { (window as unknown as { __noSend: boolean }).__noSend = true; } });
  await c.type('Hello there');
  const warning = c.page.locator('.notice', { hasText: 'cannot find the send button' });
  await expect(warning).toBeVisible();
  await warning.getByRole('button', { name: 'OK' }).click();
  await c.page.waitForTimeout(2500);
  await expect(warning).toBeHidden();
});
