import { expect, test } from './fixtures.js';

async function embed(page, width, height) {
  await page.setViewportSize({ width: width + 40, height: height + 40 });
  await page.goto('/');
  await page.evaluate(({ width, height }) => {
    document.body.innerHTML = `<iframe title="Portal game" src="/" style="position:fixed;inset:0;width:${width}px;height:${height}px;border:0"></iframe>`;
  }, { width, height });
  const game = page.frameLocator('iframe');
  await game.getByRole('button', { name: /LET'S PLAY/ }).waitFor();
  return game;
}

test('CrazyGames desktop iframe sizes retain a readable arena and HUD', async ({ page }) => {
  for (const [width, height] of [[800, 450], [907, 510], [1216, 684], [1077, 606], [821, 462]]) {
    const game = await embed(page, width, height);
    const metrics = await game.locator('body').evaluate(() => ({
      embedded: document.body.classList.contains('embedded'),
      arena: document.querySelector('#arena-wrap').getBoundingClientRect().toJSON(),
      labelSize: parseFloat(getComputedStyle(document.querySelector('.hud > div > span')).fontSize),
      phaseSize: parseFloat(getComputedStyle(document.querySelector('#phase')).fontSize),
      menuSize: parseFloat(getComputedStyle(document.querySelector('.menu-links > button')).fontSize),
      height: document.documentElement.scrollHeight,
      viewport: innerHeight,
    }));
    expect(metrics.embedded).toBe(true);
    expect(metrics.arena.width).toBeGreaterThanOrEqual(350);
    expect(metrics.height).toBeLessThanOrEqual(metrics.viewport + 2);
    expect(Math.min(metrics.labelSize, metrics.phaseSize, metrics.menuSize)).toBeGreaterThanOrEqual(11);
    await game.getByRole('button', { name: /LET'S PLAY/ }).click();
    await expect(game.locator('#overlay')).toBeHidden();
    await expect.poll(() => game.locator('#score').innerText()).not.toBe('00000');
  }
});

test('a touch-capable fine-pointer laptop does not display mobile controls', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) => query === '(pointer: coarse)' ? { matches: false } : original(query);
  });
  await page.goto('/');
  await page.getByRole('button', { name: /LET'S PLAY/ }).waitFor();
  expect(await page.evaluate(() => document.body.classList.contains('touch'))).toBe(false);
  await context.close();
});

test('gameplay clock remains consistent at 144 Hz and 165 Hz', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /LET'S PLAY/ }).click();
  const times = await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.scene.pause();
    s.obstacles.nextSpawn = Infinity;
    s.collectibles.nextSpawn = Infinity;
    s.powerups.nextSpawn = Infinity;
    return [60, 144, 165].map((fps) => {
      s.run.time = 0; s.accumulator = 0;
      for (let i = 0; i < fps * 5; i++) s.update(0, 1000 / fps);
      return s.run.time;
    });
  });
  for (const time of times) expect(Math.abs(time - times[0])).toBeLessThanOrEqual(1 / 60 + 0.0001);
});
