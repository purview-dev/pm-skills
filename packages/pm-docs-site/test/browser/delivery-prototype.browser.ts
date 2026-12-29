import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

test('synthetic waitlist works with keyboard and recovers from service failure', async ({ page }) => {
  const root = resolve(import.meta.dirname, '../../../../examples/demo/public/delivery-prototype');
  const files: Record<string, string> = {
    'index.html': 'text/html',
    'styles.css': 'text/css',
    'tokens.css': 'text/css',
    'app.mjs': 'text/javascript',
    'state.mjs': 'text/javascript',
  };
  await page.route('http://delivery-prototype.test/**', async (route) => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    if (!(name in files)) return route.fulfill({ status: 404 });
    return route.fulfill({ contentType: files[name], body: await readFile(resolve(root, name), 'utf8') });
  });
  await page.goto('http://delivery-prototype.test/');
  const action = page.getByRole('button', { name: 'Join waitlist' });
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('You are on the waitlist.');
  const leave = page.getByRole('button', { name: 'Leave waitlist' });
  await expect(leave).toBeFocused();
  await page.getByRole('checkbox', { name: 'Fail the next request' }).check();
  await leave.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Try again');
  await expect(leave).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toHaveText('You are not on the waitlist.');
  await expect(action).toBeFocused();
  await page.setViewportSize({ width: 320, height: 720 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
