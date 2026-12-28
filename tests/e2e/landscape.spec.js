import { expect, test } from './fixtures.js';

async function phone(browser, viewport) {
  const context = await browser.newContext({
    viewport,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: /LET'S PLAY/ }).waitFor();
  return { context, page };
}

async function expectUsableLayout(page, minimumArena) {
  const metrics = await page.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
    return {
      width: innerWidth,
      height: innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      arena: rect('#arena-wrap'),
      canvas: rect('canvas'),
      joystick: rect('#joystick'),
      pulse: rect('#pulse-button'),
      hud: rect('#hud'),
    };
  });
  expect(metrics.arena.width).toBeGreaterThanOrEqual(minimumArena);
  expect(metrics.canvas.width).toBeGreaterThanOrEqual(minimumArena - 2);
  expect(Math.abs(metrics.arena.width - metrics.arena.height)).toBeLessThan(2);
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width + 1);
  expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.height + 1);
  for (const rect of [metrics.arena, metrics.joystick, metrics.pulse, metrics.hud]) {
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.top).toBeGreaterThanOrEqual(0);
    expect(rect.right).toBeLessThanOrEqual(metrics.width + 1);
    expect(rect.bottom).toBeLessThanOrEqual(metrics.height + 1);
  }
  const overlap = Math.min(metrics.arena.right, metrics.joystick.right)
    - Math.max(metrics.arena.left, metrics.joystick.left);
  expect(overlap).toBeLessThanOrEqual(0);
}

test('Android landscape has a playable arena rather than a collapsed grid', async ({ browser }) => {
  const { context, page } = await phone(browser, { width: 844, height: 390 });
  try {
    await expectUsableLayout(page, 280);
    await page.getByRole('button', { name: /LET'S PLAY/ }).tap();
    await expect(page.locator('#overlay')).toBeHidden();
    await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.time)).toBeGreaterThan(0.1);
  } finally { await context.close(); }
});

test('short Android landscape windows fit arena and controls', async ({ browser }) => {
  const { context, page } = await phone(browser, { width: 640, height: 280 });
  try {
    for (const viewport of [
      { width: 640, height: 280 },
      { width: 568, height: 320 },
      { width: 740, height: 360 },
      { width: 915, height: 412 },
    ]) {
      await page.setViewportSize(viewport);
      await expectUsableLayout(page, Math.min(viewport.height - 100, 280));
    }
  } finally { await context.close(); }
});

test('portrait-to-landscape rotation can resume and accept simultaneous touch input', async ({ browser }) => {
  const { context, page } = await phone(browser, { width: 390, height: 844 });
  try {
    await page.getByRole('button', { name: /LET'S PLAY/ }).tap();
    await page.waitForFunction(() => window.__NEON__?.scene.run);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.getByRole('button', { name: /^RESUME/ })).toBeVisible();
    await expectUsableLayout(page, 280);
    const pausedTime = await page.evaluate(() => window.__NEON__.scene.run.time);
    await page.getByRole('button', { name: /^RESUME/ }).tap();
    await page.waitForFunction(() => window.__NEON__.state === 'playing');
    expect(await page.evaluate(() => window.__NEON__.scene.run.time)).toBeLessThan(pausedTime + 0.3);
    const joystick = await page.locator('#joystick').boundingBox();
    const pulse = await page.locator('#pulse-button').boundingBox();
    const x = await page.evaluate(() => window.__NEON__.scene.player.x);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
      { x: joystick.x + joystick.width / 2 + 28, y: joystick.y + joystick.height / 2, id: 1 },
      { x: pulse.x + pulse.width / 2, y: pulse.y + pulse.height / 2, id: 2 },
    ] });
    await expect.poll(() => page.evaluate(() => window.__NEON__.scene.player.x)).toBeGreaterThan(x + 10);
    expect(await page.evaluate(() => window.__NEON__.scene.run.pulseReadyAt)).toBeGreaterThan(0);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(await page.evaluate(() => window.__NEON__.input.touch)).toEqual({ x: 0, y: 0 });
  } finally { await context.close(); }
});

test('CrazyGames-style mobile iframe supports landscape play and rotation', async ({ browser }) => {
  const { context, page } = await phone(browser, { width: 390, height: 844 });
  try {
    await page.route('**/mobile-landscape-host', (route) => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body{margin:0}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style><iframe title="Portal game" src="/"></iframe>',
    }));
    await page.goto('/mobile-landscape-host');
    const game = page.frameLocator('iframe');
    await game.getByRole('button', { name: /LET'S PLAY/ }).tap();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(game.getByRole('button', { name: /^RESUME/ })).toBeVisible();
    const frame = page.frames().find((candidate) => candidate.parentFrame() === page.mainFrame());
    await expectUsableLayout(frame, 280);
    await game.getByRole('button', { name: /^RESUME/ }).tap();
    await frame.waitForFunction(() => window.__NEON__.state === 'playing');
    await game.getByRole('button', { name: 'Activate pulse' }).tap();
    expect(await frame.evaluate(() => window.__NEON__.scene.run.pulseReadyAt)).toBeGreaterThan(0);
    await page.screenshot({ path: 'test-results/android-landscape-iframe-after.png' });
  } finally { await context.close(); }
});

test('landscape width budget respects asymmetric safe-area padding', async ({ browser }) => {
  const { context, page } = await phone(browser, { width: 568, height: 320 });
  try {
    await page.locator('#app').evaluate((app) => {
      app.style.setProperty('--touch-safe-left', '64px');
      app.style.setProperty('--touch-safe-right', '32px');
    });
    await expectUsableLayout(page, 200);
    const column = await page.locator('.game-column').boundingBox();
    expect(column.x).toBeGreaterThanOrEqual(64);
    expect(column.x + column.width).toBeLessThanOrEqual(568 - 32);
  } finally { await context.close(); }
});
