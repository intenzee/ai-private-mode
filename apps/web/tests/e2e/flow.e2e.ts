import { expect, test } from '@playwright/test';
import { check, clipboard, DETAILS, MESSAGE, noSidewaysScroll, open, paste, placeholder, safeText, tap } from './helpers.ts';

test.beforeEach(({ page }) => open(page));

test('from pasted text to a reply with the details put back', async ({ page }) => {
  await check(page, MESSAGE);
  await expect(page.locator('#review')).toContainText('We can miss things. Read the safe text before you send it.');
  for (const value of [DETAILS.name, DETAILS.aadhaar, DETAILS.phone, DETAILS.email]) {
    await expect(page.locator('#original mark.found', { hasText: value })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: value })).toBeChecked();
  }
  const safe = await safeText(page);
  for (const value of [DETAILS.name, DETAILS.aadhaar, DETAILS.phone, DETAILS.email]) expect(safe).not.toContain(value);
  expect(safe).toContain('order 2291');

  await tap(page, 'Copy safe text');
  await expect(page.locator('#copy-note')).toContainText('Copied');
  expect(await clipboard(page)).toBe(safe);

  const name = placeholder(safe, 'NAME');
  const phone = placeholder(safe, 'PHONE');
  await paste(page, `Dear Manager,\nI am ${name.toLowerCase()}. Call ${phone} or [PHONE-97].`);
  await expect(page.locator('#restored')).toHaveText(`Dear Manager,\nI am ${DETAILS.name}. Call ${DETAILS.phone} or [PHONE-97].`, { useInnerText: true });
  await expect(page.locator('#unknown')).toContainText('[PHONE-97]');
  await tap(page, 'Copy finished reply');
  await expect(page.locator('#copy-reply-note')).toContainText('Copied');
  expect(await clipboard(page)).toContain(`I am ${DETAILS.name}. Call ${DETAILS.phone}`);
  await noSidewaysScroll(page);
});

test('the example works in one tap, with an example reply', async ({ page }) => {
  await tap(page, 'Try an example');
  await expect(page.locator('#review')).toBeVisible();
  const safe = await safeText(page);
  for (const value of Object.values(DETAILS)) expect(safe).not.toContain(value);
  await tap(page, 'Use an example reply');
  await expect(page.locator('#restored')).toContainText(DETAILS.name);
  await expect(page.locator('#restored')).toContainText(DETAILS.phone);
  await expect(page.locator('#unknown')).toBeHidden();
});
