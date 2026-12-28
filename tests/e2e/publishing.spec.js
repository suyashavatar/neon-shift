import { expect, test } from './fixtures.js';

test('production build runs from a nested publishing path without external requests', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.goto('./');
  await page.getByRole('button', { name: /LET'S PLAY/ }).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect.poll(() => page.locator('#score').innerText()).not.toBe('00000');
  await expect(page.locator('canvas')).toBeVisible();
  expect(await page.evaluate(() => window.__NEON__)).toBeUndefined();
  expect(requests.every((url) => url.startsWith('http://127.0.0.1:4183/arcade/neon-shift/'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'RESUME →' })).toBeVisible();
  await page.getByRole('button', { name: 'RESTART RUN' }).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await page.screenshot({ path: 'test-results/production-gameplay.png' });
});

test('production instructions, settings, and saved preferences are functional', async ({ page }) => {
  await page.goto('./');
  await page.locator('.menu-links').getByRole('button', { name: 'HOW TO PLAY' }).click();
  await page.getByRole('button', { name: /GOT IT/ }).click();
  await page.locator('.menu-links').getByRole('button', { name: 'SETTINGS' }).click();
  await page.locator('[data-setting="sound"]').uncheck();
  await page.getByRole('button', { name: /DONE/ }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Enable sound' })).toBeVisible();
  const scripts = await page.locator('script[src]').evaluateAll((elements) => elements.map((e) => e.getAttribute('src')));
  expect(scripts.every((src) => src.startsWith('./'))).toBe(true);
});
