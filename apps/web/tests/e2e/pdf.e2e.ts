import { expect, test } from '@playwright/test';
import { addPdf, DETAILS, open, paste, placeholder, safeText, tap } from './helpers.ts';
import { makePdf, printPdf, type MadePage } from './pdf-fixtures.ts';

test.beforeEach(({ page }) => open(page));
const source = '#source';
const words = (text: string): MadePage => ({ lines: [[50, 780, text]] });
const problem = (page: import('@playwright/test').Page) => page.locator('#problem');

test('a printed statement, from PDF to restored reply', async ({ page, browser }) => {
  const rows = Array.from({ length: 12 }, (_, i) => `<tr><td>${i + 1} March</td><td>Payment ${i + 1}</td><td>${(i + 1) * 100}.00</td><td>${9000 - i * 100}.00</td></tr>`).join('');
  const pdf = await printPdf(browser, `
    <section><h1>Made-up Bank</h1><p>Name: ${DETAILS.name}</p><p>Mobile: ${DETAILS.phone}</p><p>Email: ${DETAILS.email}</p>
    <table><tr><td>Date</td><td>Details</td><td>Out</td><td>Balance</td></tr>${rows}</table></section>
    <p>Page two. Aadhaar number ${DETAILS.aadhaar}. Thank you for banking with us.</p>`);
  await page.locator(source).fill('Explain this statement to me.');
  await addPdf(page, pdf, 'made-up-statement.pdf');
  await expect(page.locator('#safe')).toBeVisible();
  await expect(page.locator('#pdf-result')).toHaveText('Added 2 pages from made-up-statement.pdf.');
  const text = await page.locator(source).inputValue();
  expect(text).toMatch(/^Explain this statement to me\.\n\nMade-up Bank/);
  expect(text).toContain(`Name: ${DETAILS.name}\n`);
  expect(text).toContain('3 March\tPayment 3\t300.00\t8800.00\n4 March');
  expect(text.indexOf('12 March')).toBeLessThan(text.indexOf('Page two'));
  const safe = await safeText(page);
  for (const value of [DETAILS.name, DETAILS.phone, DETAILS.email, DETAILS.aadhaar]) expect(safe).not.toContain(value);
  await paste(page, `Hello ${placeholder(safe, 'NAME')}, you spent 7,800 rupees.`);
  await expect(page.locator('#restored')).toHaveText(`Hello ${DETAILS.name}, you spent 7,800 rupees.`);
});

test('a PDF in Hindi', async ({ page, browser }) => {
  await addPdf(page, await printPdf(browser, `<p>मेरा नाम रवि कुमार है।</p><p>मोबाइल नंबर ${DETAILS.phone}</p>`));
  await expect(page.locator('#safe')).toBeVisible();
  expect(await page.locator(source).inputValue()).toBe(`मेरा नाम रवि कुमार है।\n\nमोबाइल नंबर ${DETAILS.phone}`);
  await expect(page.locator('#pdf-result')).not.toContainText('font');
  await expect(page.locator('#safe')).not.toContainText(/रवि|98765/);
});

test('labels drawn first and values afterwards end up on the same lines', async ({ page }) => {
  await addPdf(page, makePdf([{ lines: [
    [50, 780, 'Name:'], [50, 760, 'Mobile:'], [50, 740, 'Email:'],
    [200, 780, DETAILS.name], [200, 760, DETAILS.phone], [200, 740, DETAILS.email],
  ] }]));
  await expect(page.locator('#safe')).toBeVisible();
  await expect(page.locator(source)).toHaveValue(`Name:\t${DETAILS.name}\nMobile:\t${DETAILS.phone}\nEmail:\t${DETAILS.email}`);
});

test('a scan is refused, also with the name of a scanning app on each page', async ({ page }) => {
  await addPdf(page, makePdf([{ picture: true }, { picture: true }]));
  await expect(problem(page)).toHaveText("This looks like a scan or photo. We can't read those yet.");
  await expect(page.locator(source)).toHaveValue('');
  await addPdf(page, makePdf([{ picture: true, ...words('Scanned by Made-up Scanner') }]));
  await expect(problem(page)).toBeVisible();
  await expect(page.locator(source)).toHaveValue('');
});

test('a mix of text and scans says which pages were not read', async ({ page }) => {
  await addPdf(page, makePdf([words(`Please call ${DETAILS.phone} about the bill.`), { picture: true }, { picture: true, ...words('Page 3') }, { picture: true }]));
  await expect(page.locator('#safe')).toBeVisible();
  await expect(page.locator('#pdf-result')).toBeInViewport();
  await expect(page.locator('#pdf-result')).toContainText('Added 2 of 4 pages');
  await expect(page.locator('#pdf-result')).toContainText('Pages 2 and 4 were not read');
  await expect(page.locator('#pdf-result')).toContainText('Page 3 has very little text');
});

test('a locked PDF asks for its password, again if it is wrong, and can be cancelled', async ({ page }) => {
  const locked = makePdf([words(`My number is ${DETAILS.phone}, please call in the morning.`)], 'made-up-1');
  await addPdf(page, locked);
  const box = page.getByLabel('This PDF is locked. Type its password to open it.');
  await expect(box).toBeFocused();
  await box.fill('wrong');
  await tap(page, 'Open PDF');
  const again = page.getByLabel("That password didn't work. Try again.");
  await expect(again).toHaveValue('');
  await again.fill('made-up-1');
  await again.press('Enter');
  await expect(page.locator('#safe')).toContainText('please call in the morning');
  await expect(page.locator('#safe')).not.toContainText(DETAILS.phone);

  await addPdf(page, locked);
  await expect(box).toBeVisible();
  await tap(page, 'Cancel');
  await expect(box).toBeHidden();
  await expect(page.getByRole('button', { name: 'Add a PDF' })).toBeEnabled();
});

test('broken, wrong, too long and too big files each get a clear message', async ({ page }) => {
  await addPdf(page, Buffer.from('%PDF-1.7\nthis is not really a PDF'));
  await expect(problem(page)).toContainText("couldn't open this PDF");
  await addPdf(page, Buffer.from('just some words'), 'notes.pdf');
  await expect(problem(page)).toContainText("isn't a PDF");
  await addPdf(page, makePdf(Array.from({ length: 201 }, () => words('Hello'))));
  await expect(problem(page)).toContainText('too many pages');
  await addPdf(page, Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(20 * 1024 * 1024)]));
  await expect(problem(page)).toContainText('too big');
  // Still works afterwards.
  await addPdf(page, makePdf([words(`The page is fine now. Call ${DETAILS.phone}.`)]));
  await expect(page.locator('#safe')).toContainText('The page is fine now.');
  await expect(problem(page)).toBeHidden();
});

test('says so when a font could not be read', async ({ page }) => {
  await addPdf(page, makePdf([{ ...words('This line is in ordinary letters and it is long enough.'), cjk: true }]));
  await expect(page.locator('#safe')).toBeVisible();
  await expect(page.locator('#pdf-result')).toContainText('Some letters use a font that we could not read');
});

test('a long statement is read in full, and unticking one item does not redraw the long list', async ({ page }) => {
  const pdf = makePdf(Array.from({ length: 120 }, (_, p) => ({
    lines: Array.from({ length: 25 }, (_, i): [number, number, string] => [50, 780 - i * 20, `${i + 1} March  Paid shop${p}x${i}@example.com  ${i * 3}.00`]),
  })));
  await addPdf(page, pdf);
  await expect(page.locator('#safe')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#pdf-result')).toContainText('Added 120 pages');
  expect(await safeText(page)).not.toContain('@example.com');
  const result = await page.evaluate(() => {
    const boxes = document.querySelectorAll<HTMLInputElement>('#found input');
    boxes[1]!.click();
    return { count: boxes.length, sameRow: boxes[1]!.isConnected, ticked: boxes[1]!.checked, safe: document.querySelector('#safe')!.textContent!.match(/\S+@example\.com/g) };
  });
  expect(result).toEqual({ count: 3000, sameRow: true, ticked: false, safe: ['shop0x1@example.com'] });
});

test('says that text typed into form boxes may be missing', async ({ page }) => {
  await addPdf(page, makePdf([{ ...words('Please fill in this made-up form and send it back.'), formText: 'Asha' }]));
  await expect(page.locator('#safe')).toBeVisible();
  await expect(page.locator('#pdf-result')).toContainText('What is typed in the boxes may be missing here');
});
