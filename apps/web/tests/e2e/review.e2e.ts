import { expect, test } from '@playwright/test';
import { check, clipboard, DETAILS, MESSAGE, open, paste, placeholder, safeText, tap } from './helpers.ts';

test.beforeEach(({ page }) => open(page));

test('unticking leaves a detail visible, and ticking hides it under the same label', async ({ page }) => {
  await check(page, MESSAGE);
  const label = placeholder(await safeText(page), 'PHONE');
  const box = page.getByRole('checkbox', { name: DETAILS.phone });
  await box.click();
  await expect(page.locator('#safe')).toContainText(DETAILS.phone);
  await expect(page.locator('#safe')).not.toContainText(label);
  await expect(page.locator('#safe')).not.toContainText(DETAILS.aadhaar);
  await expect(box).toBeFocused();
  await box.click();
  await expect(page.locator('#safe')).toContainText(label);
  await expect(page.locator('#safe')).not.toContainText(DETAILS.phone);
});

test('hides typed words everywhere, and says when they are not there', async ({ page }) => {
  await check(page, 'The Bluebird project is late. Ask the Bluebird team why.');
  await expect(page.locator('#summary')).toContainText("didn't find any private details");
  const box = page.getByLabel(/Missed something/);
  await box.fill('Blackbird');
  await tap(page, 'Hide this');
  await expect(page.locator('#phrase-note')).toContainText("can't find that");
  await box.fill('Bluebird');
  await box.press('Enter');
  await expect(page.locator('#phrase-note')).toContainText('Hidden: Bluebird');
  const safe = await safeText(page);
  expect(safe).not.toContain('Bluebird');
  expect(safe.split(placeholder(safe, 'CUSTOM'))).toHaveLength(3);
  await page.getByRole('checkbox', { name: 'Bluebird' }).click();
  await expect(page.locator('#safe')).toContainText('The Bluebird project');
});

test('hides selected text by touch, as whole words, across a found detail', async ({ page }) => {
  await check(page, `Patient Meera lives near ${DETAILS.phone} Banyan Tree School.`);
  const select = (from: string, to: string) => page.locator('#original').evaluate((root, [a, b]) => {
    const text = root.textContent!;
    const point = (at: number): [Node, number] => {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (at <= n.textContent!.length) return [n, at];
        at -= n.textContent!.length;
      }
      throw new Error('outside');
    };
    getSelection()!.setBaseAndExtent(...point(text.indexOf(a!)), ...point(text.indexOf(b!) + b!.length));
  }, [from, to]);
  await select('anyan', 'Schoo');
  const hide = page.getByRole('button', { name: /^Hide “Banyan Tree School”/ });
  await expect(hide).toBeVisible();
  await hide.tap();
  await expect(hide).toBeHidden();
  await expect(page.locator('#safe')).not.toContainText(/Banyan|School/);

  await select('near', '43210');
  await page.getByRole('button', { name: /^Hide “near/ }).tap();
  const safe = await safeText(page);
  expect(safe).not.toContain('near');
  expect(safe).not.toContain(DETAILS.phone);
  expect(safe).toMatch(/^Patient .*lives /);
});

test('editing the text takes the old safe version away until it is checked again', async ({ page }) => {
  await check(page, MESSAGE);
  const source = page.getByLabel('Your message, letter or statement');
  await source.press('End');
  await source.pressSequentially(' PAN ABCPE1234F');
  await expect(page.locator('#review')).toBeHidden();
  await expect(page.locator('#safe')).toBeEmpty();
  await expect(page.locator('#original')).toBeEmpty();
  await expect(page.getByRole('button', { name: 'Copy safe text' })).toBeHidden();
  await expect(page.locator('#summary')).toContainText('You changed the text');
  await tap(page, 'Check again');
  await expect(page.locator('#safe')).toBeVisible();
  await expect(page.locator('#safe')).not.toContainText('ABCPE1234F');
});

test('a second message in the same chat keeps the same labels, and starting over clears them', async ({ page }) => {
  await check(page, `Call ${DETAILS.phone} about ${DETAILS.email}.`);
  const first = await safeText(page);
  const phone = placeholder(first, 'PHONE');
  const email = placeholder(first, 'EMAIL');
  await tap(page, 'Write another message in this chat');
  await expect(page.locator('#source')).toHaveValue('');
  await expect(page.locator('#review')).toBeHidden();
  await check(page, `Now try 91234 56780 first, then ${DETAILS.phone}.`);
  const second = await safeText(page);
  expect(second).toContain(`then ${phone}`);
  expect(second.match(/\[PHONE-\d+\]/g)).toHaveLength(2);
  // A detail from the first message can still be put back.
  await paste(page, `Write to ${email}.`);
  await expect(page.locator('#restored')).toHaveText(`Write to ${DETAILS.email}.`);

  await tap(page, 'Start over');
  await tap(page, 'Keep my text');
  await expect(page.locator('#restored')).toHaveText(`Write to ${DETAILS.email}.`);
  await tap(page, 'Start over');
  await tap(page, 'Clear everything');
  await expect(page.locator('#source')).toHaveValue('');
  await expect(page.locator('#reply-body')).toBeHidden();
  expect(await page.evaluate(() => document.body.textContent)).not.toContain(DETAILS.email);
  await check(page, 'Hello');
  await paste(page, `Write to ${email}.`);
  await expect(page.locator('#restored')).toHaveText(`Write to ${email}.`);
  await expect(page.locator('#unknown')).toContainText(email);
});

test('Hindi text is hidden, shown and put back', async ({ page }) => {
  await check(page, `मेरा नाम रवि कुमार है। मेरा मोबाइल नंबर ${DETAILS.phone} है। कृपया बैंक को पत्र लिखें।`);
  await expect(page.locator('#original mark.found', { hasText: 'रवि कुमार' })).toBeVisible();
  const safe = await safeText(page);
  expect(safe).not.toMatch(/रवि|कुमार|98765/);
  expect(safe).toContain('कृपया बैंक को पत्र लिखें।');
  await tap(page, 'Copy safe text');
  await expect(page.locator('#copy-note')).toContainText('Copied');
  expect(await clipboard(page)).toBe(safe);
  await paste(page, `आपका नाम ${placeholder(safe, 'NAME')} है।`);
  await expect(page.locator('#restored')).toHaveText('आपका नाम रवि कुमार है।');
});

test('warns before the tab is closed, but only when something would be lost', async ({ page }) => {
  let asked = 0;
  page.on('dialog', (d) => { asked++; void d.accept(); });
  await page.reload();
  expect(asked).toBe(0);
  await check(page, MESSAGE);
  await page.reload();
  expect(asked).toBe(1);
  // Nothing comes back after a reload.
  await expect(page.locator('#source')).toHaveValue('');
  await expect(page.locator('#review')).toBeHidden();
});

test('fits a 360 px phone without sideways scrolling, and boxes do not make iPhones zoom', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await check(page, `${MESSAGE} ${'x'.repeat(300)}`);
  await paste(page, `Reply ${'y'.repeat(300)}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const tooSmall = await page.evaluate(() => [...document.querySelectorAll('textarea, input')]
    .filter((n) => parseFloat(getComputedStyle(n).fontSize) < 16 && (n as HTMLElement).offsetParent && (n as HTMLInputElement).type !== 'checkbox').map((n) => n.id));
  expect(tooSmall).toEqual([]);
  const shortButtons = await page.evaluate(() => [...document.querySelectorAll('button, .links a, .item')]
    .filter((n) => (n as HTMLElement).offsetParent && n.getBoundingClientRect().height < 44).map((n) => n.textContent));
  expect(shortButtons).toEqual([]);
});
