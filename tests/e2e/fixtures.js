import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  cleanConsole: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await use();
    expect(errors, 'No console errors or uncaught page exceptions').toEqual([]);
  }, { auto: true }],
});
export { expect };
