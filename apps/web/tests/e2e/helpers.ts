import { expect, type Page } from '@playwright/test';
import { asFile } from './pdf-fixtures.ts';

/** Made up. The same details as the page's own example. */
export const DETAILS = {
  name: 'Ravi Kumar',
  address: 'Flat 12, Lotus Apartments, MG Road, Pune 411001',
  aadhaar: '2345 6789 0124',
  phone: '98765 43210',
  email: 'ravi.kumar@example.com',
};
export const MESSAGE = `My name is ${DETAILS.name}. My Aadhaar number is ${DETAILS.aadhaar}, my phone number is ${DETAILS.phone} and my email is ${DETAILS.email}. Write a complaint letter about order 2291.`;

export async function open(page: Page) {
  await page.goto('/');
  // The PDF reader is fetched with the page, so that it works without a connection later.
  await expect(page.locator('html')).toHaveAttribute('data-pdf', 'ready');
}
export async function check(page: Page, text: string) {
  await page.getByLabel('Your message, letter or statement').fill(text);
  await page.getByRole('button', { name: /^Check/ }).click();
  await expect(page.locator('#review')).toBeVisible();
}
export const safeText = (page: Page) => page.locator('#safe').evaluate((n) => n.textContent ?? '');
export const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
export const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
export async function addPdf(page: Page, pdf: Buffer, name?: string) {
  await page.locator('#pdf-file').setInputFiles(asFile(pdf, name));
}
export async function paste(page: Page, text: string) {
  await page.getByLabel("The AI's reply").fill(text);
}
export function placeholder(text: string, type: string): string {
  const found = text.match(new RegExp(`\\[${type}-\\d+\\]`))?.[0];
  expect(found, `a ${type} placeholder in the safe text`).toBeTruthy();
  return found!;
}
export async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
