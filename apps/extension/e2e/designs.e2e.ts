/** Replies have to be found on the newer page designs too, and a miss must never be silent. */
import { CHATGPT, EMAIL, expect, NEW_DESIGNS, test } from './fixtures.ts';

for (const site of NEW_DESIGNS) {
  test(`${site.name}: the reply shows the real details, next to another extension's button`, async ({ open }) => {
    const c = await open(site, { ask: false });
    // Another extension that insists on sitting directly after each reply.
    await c.page.evaluate((reply) => {
      const buttons = new WeakMap<Element, HTMLElement>();
      const place = () => document.querySelectorAll(reply).forEach((el) => {
        const b = buttons.get(el) ?? Object.assign(document.createElement('div'), { className: 'other-extension', textContent: 'Check sources' });
        buttons.set(el, b);
        if (el.nextElementSibling !== b) { (window as unknown as { __moves: number }).__moves = ((window as unknown as { __moves?: number }).__moves ?? 0) + 1; el.after(b); }
      });
      new MutationObserver(place).observe(document.querySelector('#thread')!, { childList: true, subtree: true });
    }, site.reply);
    for (const n of [1, 2]) {
      await c.type(`My email is ${EMAIL}`);
      await c.page.keyboard.press('Enter');
      await c.page.waitForFunction((k) => (window as unknown as { __replies?: number }).__replies === k, n);
      await expect(c.card).toHaveCount(n);
      await expect(c.inCard).toContainText(`My details are ${EMAIL}. Please reply soon.`);
      await expect(c.inCard).not.toContainText(/ChatGPT said|Thinking/);
    }
    expect(c.posted).toEqual(['My email is [EMAIL-1]', 'My email is [EMAIL-1]']);
    await expect(c.page.locator('.other-extension')).toHaveCount(2);
    const moves = () => c.page.evaluate(() => (window as unknown as { __moves: number }).__moves);
    const before = await moves();
    await c.page.waitForTimeout(700);
    expect(await moves(), 'the two extensions keep moving each other').toBe(before);
    expect((await c.pageCanRead()).now).not.toContain(EMAIL);
    c.expectNoLeak(EMAIL);
  });
}

test('replies it cannot find are reported, not passed over in silence', async ({ open }) => {
  const c = await open(CHATGPT, { ask: false });
  // A future design, with none of the marks we know.
  await c.page.evaluate(() => {
    const reply = document.querySelector('template')!.content;
    for (const el of reply.querySelectorAll('*')) { el.removeAttribute('data-turn'); el.removeAttribute('data-message-author-role'); }
  });
  await c.type(`My email is ${EMAIL}`);
  await c.page.keyboard.press('Enter');
  const notice = c.page.locator('.notice', { hasText: 'We cannot find the replies' });
  await expect(notice).toBeVisible();
  await expect(notice).not.toContainText(EMAIL);
  expect(c.posted).toEqual(['My email is [EMAIL-1]']);
});
