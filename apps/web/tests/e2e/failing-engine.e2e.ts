import { expect, test } from '@playwright/test';
import { check, DETAILS, MESSAGE, open, tap } from './helpers.ts';

for (const [what, word] of [['one check fails', 'BREAK-ONE-CHECK'], ['the whole check crashes', 'BREAK-EVERYTHING']] as const) {
  test(`when ${what}, no safe text is offered, and an earlier result is gone`, async ({ page }) => {
    await open(page);
    await check(page, MESSAGE);
    await expect(page.locator('#safe')).not.toBeEmpty();
    await page.locator('#source').fill(`${MESSAGE} ${word}`);
    await tap(page, 'Check again');
    await expect(page.getByRole('alert').filter({ hasText: "We couldn't check this text properly" })).toBeVisible();
    await expect(page.locator('#review')).toBeHidden();
    await expect(page.locator('#safe')).toBeEmpty();
    await expect(page.getByRole('button', { name: 'Copy safe text' })).toBeHidden();
    // And it recovers.
    await check(page, `Call ${DETAILS.phone}`);
    await expect(page.locator('#safe')).toHaveText(/^Call \[PHONE-\d+\]$/);
    await expect(page.locator('#problem')).toBeHidden();
  });
}
