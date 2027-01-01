/** The main path and every choice, on each site's sample page. */
import { AADHAAR, EMAIL, expect, PHONE, SITES, test } from './fixtures.ts';

const MESSAGE = `My Aadhaar is ${AADHAAR} and my email is ${EMAIL}. Write a complaint letter.`;
const SAFE = 'My Aadhaar is [AADHAAR-1] and my email is [EMAIL-1]. Write a complaint letter.';

for (const site of SITES) {
  test.describe(site.name, () => {
    for (const how of ['Enter', 'the send button']) {
      test(`hold, hide and send with ${how}, then restore the reply`, async ({ open }) => {
        const c = await open(site);
        await c.type(MESSAGE);
        if (how === 'Enter') await c.page.keyboard.press('Enter'); else await c.page.locator(site.send).click();
        await expect(c.review).toBeVisible();
        await expect(c.review).toContainText('We found 2 private details');
        await expect(c.review.getByRole('region', { name: 'What the AI will see' })).toHaveText(SAFE);
        expect(c.posted).toEqual([]);

        await c.page.waitForTimeout(400);
        await c.review.getByRole('button', { name: 'Hide and send' }).click();
        await expect.poll(() => c.posted).toEqual([SAFE]);
        await expect(c.page).toHaveURL(site.chat);

        const full = c.inCard.getByRole('region', { name: 'Reply with your details' });
        await expect(full).toContainText('Please reply soon.');
        await expect(full).toContainText(AADHAAR);
        await expect(full).toContainText(EMAIL);
        await expect(c.card).toHaveCount(1);
        await c.page.waitForFunction(() => (window as unknown as { __replies?: number }).__replies === 1);
        await expect(c.card).toHaveCount(1);
        await expect(full).toContainText(AADHAAR);
        // The page itself still only has placeholders.
        const { now } = await c.pageCanRead();
        expect(now).toContain('[aadhaar-1]');
        expect(now).not.toContain(AADHAAR);
        expect(now).not.toContain(EMAIL);
        c.expectNoLeak(AADHAAR, EMAIL);
        expect(c.posted).toHaveLength(1);
      });
    }

    test('untick one item', async ({ open }) => {
      const c = await open(site);
      await c.type(MESSAGE);
      await c.page.keyboard.press('Enter');
      await c.review.getByRole('checkbox', { name: /Email/ }).uncheck();
      await expect(c.review.getByRole('region', { name: 'What the AI will see' })).toContainText(EMAIL);
      await c.page.waitForTimeout(400);
      await c.review.getByRole('button', { name: 'Hide and send' }).click();
      await expect.poll(() => c.posted).toEqual([`My Aadhaar is [AADHAAR-1] and my email is ${EMAIL}. Write a complaint letter.`]);
      c.expectNoLeak(AADHAAR);
    });

    test('send without hiding, and keep editing', async ({ open }) => {
      const c = await open(site);
      await c.type(MESSAGE);
      await c.page.keyboard.press('Enter');
      await c.review.getByRole('button', { name: 'Keep editing' }).click();
      await expect(c.review).toBeHidden();
      expect(c.posted).toEqual([]);
      await expect(c.box).toBeFocused();
      await c.page.keyboard.press('Enter');
      await c.review.getByRole('button', { name: 'Send without hiding' }).click();
      await expect.poll(() => c.posted).toEqual([MESSAGE]);
      await c.page.waitForTimeout(300);
      await expect(c.review).toBeHidden();
      expect(c.posted).toHaveLength(1);
    });

    test('paste is checked before the site sees it', async ({ open }) => {
      const c = await open(site);
      await c.paste(`Call me on ${PHONE}\nor write to ${EMAIL}`);
      await expect(c.pasteReview).toBeVisible();
      await c.page.keyboard.press('ControlOrMeta+A');
      const during = await c.pageCanRead();
      for (const secret of [PHONE, EMAIL]) { expect(during.now).not.toContain(secret); expect(during.heard).not.toContain(secret); }
      await c.page.waitForTimeout(400);
      await c.pasteReview.getByRole('button', { name: 'Hide and paste' }).click();
      await expect.poll(async () => (await c.pageCanRead()).now).toContain('[EMAIL-1]');
      const { now, heard } = await c.pageCanRead();
      for (const secret of [PHONE, EMAIL]) { expect(now).not.toContain(secret); expect(heard).not.toContain(secret); }
      await c.page.keyboard.press('Enter');
      await expect.poll(() => c.posted).toEqual(['Call me on [PHONE-1]\nor write to [EMAIL-1]']);
      await expect(c.inCard).toContainText(PHONE);
      c.expectNoLeak(PHONE, EMAIL);
    });

    test('private box: the site never sees what was typed', async ({ open }) => {
      const c = await open(site);
      await c.page.getByRole('button', { name: 'Private box' }).click();
      const dialog = c.dialog('Private box');
      const field = dialog.getByLabel('Write in private');
      await field.pressSequentially(`Mail ${EMAIL} `);
      await c.page.keyboard.press('Enter');
      await c.page.keyboard.insertText('Second line');
      await expect(dialog.getByRole('region', { name: 'What the AI will see' })).toContainText('Mail [EMAIL-1]');
      await c.page.keyboard.press('ControlOrMeta+A');
      const during = await c.pageCanRead();
      await dialog.getByRole('button', { name: 'Put in message box' }).click();
      await expect(dialog).toBeHidden();
      await expect.poll(async () => (await c.pageCanRead()).now).toContain('[EMAIL-1]');
      const after = await c.pageCanRead();
      for (const seen of [during.now, during.heard, after.now, after.heard]) { expect(seen).not.toContain(EMAIL); expect(seen).not.toContain('asha'); }
      // Single letters of typed words must not have reached the page's listeners either.
      expect(during.heard).not.toMatch(/^key\w+ \| [a-z]( |$)/m);
      expect(c.posted).toEqual([]);
      await c.page.locator(site.send).click();
      await expect.poll(() => c.posted.length).toBe(1);
      expect(c.posted[0]!.replace(/\s+\n/, '\n')).toBe('Mail [EMAIL-1]\nSecond line');
      await expect(c.inCard).toContainText(EMAIL);
      c.expectNoLeak(EMAIL);
    });

    test('a message with nothing to hide goes straight through, once', async ({ open }) => {
      const c = await open(site);
      // At once after typing, before the early check is done.
      await c.type('Write a poem about rain');
      await c.page.keyboard.press('Enter');
      await expect.poll(() => c.posted).toEqual(['Write a poem about rain']);
      // After a pause, when the early check is done.
      await c.type('And one about the sun');
      await c.page.waitForTimeout(300);
      await c.page.locator(site.send).click();
      await expect.poll(() => c.posted).toHaveLength(2);
      await c.page.waitForTimeout(300);
      expect(c.posted).toHaveLength(2);
      await expect(c.page.locator('dialog')).toHaveCount(0);
      await expect(c.card).toHaveCount(0);
    });

    test('Shift+Enter and Hindi typing do not trigger the check', async ({ open }) => {
      const c = await open(site);
      await c.type(`My email is ${EMAIL}`);
      await c.page.keyboard.press('Shift+Enter');
      const cdp = await c.context.newCDPSession(c.page);
      await cdp.send('Input.imeSetComposition', { text: 'नमस्ते', selectionStart: 6, selectionEnd: 6 });
      // While a word is being composed, Enter only confirms the word.
      await c.box.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true, composed: true })));
      await c.page.waitForTimeout(250);
      await expect(c.review).toBeHidden();
      expect(c.posted).toEqual([]);
      await c.page.keyboard.insertText('नमस्ते');
      await c.page.keyboard.press('Enter');
      await expect(c.review).toBeVisible();
    });

    test('a failed check holds the message and says so', async ({ open }) => {
      const c = await open(site);
      await c.page.evaluate(() => { document.documentElement.dataset.pmTest = 'throw'; });
      await c.type(MESSAGE);
      await c.page.keyboard.press('Enter');
      const failed = c.dialog('We could not check this message');
      await expect(failed).toContainText('It is not protected');
      expect(c.posted).toEqual([]);
      await c.page.evaluate(() => { document.documentElement.dataset.pmTest = 'partial'; });
      await failed.getByRole('button', { name: 'Try again' }).click();
      await expect(failed).toContainText('Part of the check did not run');
      await c.page.evaluate(() => { document.documentElement.dataset.pmTest = ''; });
      await failed.getByRole('button', { name: 'Try again' }).click();
      await expect(c.review).toBeVisible();
      expect(c.posted).toEqual([]);
    });

    test('a new chat forgets, the first address change does not', async ({ open }) => {
      const c = await open(site);
      const send = async (text: string) => {
        await c.type(text);
        await c.page.keyboard.press('Enter');
        await c.page.waitForTimeout(450);
        await c.review.getByRole('button', { name: 'Hide and send' }).click();
      };
      await send(`I am at ${EMAIL}`);
      await expect(c.page).toHaveURL(site.chat);
      const first = c.page.url();
      await expect(c.inCard).toContainText(EMAIL);
      await send('Also use ravi@example.com');
      await expect.poll(() => c.posted).toEqual(['I am at [EMAIL-1]', 'Also use [EMAIL-2]']);
      await c.page.getByRole('button', { name: 'New chat' }).click();
      await expect(c.card).toHaveCount(0);
      await send('Write to meena@example.com');
      await expect.poll(() => c.posted).toHaveLength(3);
      expect(c.posted[2]).toBe('Write to [EMAIL-1]');
      await expect(c.inCard).toContainText('meena@example.com');
      await expect(c.inCard).not.toContainText(EMAIL);
      expect(c.page.url()).not.toBe(first);
      c.expectNoLeak(EMAIL, 'ravi@example.com', 'meena@example.com');
    });
  });
}
