import { expect, test } from './fixtures.js';

async function start(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /LET'S PLAY/ }).click();
  await page.waitForFunction(() => window.__NEON__?.scene.run);
}

test('launches, moves, pauses, collides, and restarts without page errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  const initial = await page.evaluate(() => window.__NEON__.scene.player.x);
  await page.keyboard.down('KeyD');
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.player.x)).toBeGreaterThan(initial + 20);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'RESUME →' })).toBeVisible();
  const time = await page.evaluate(() => window.__NEON__.scene.run.time);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.__NEON__.scene.run.time)).toBe(time);
  await page.getByRole('button', { name: 'RESUME →' }).click();
  await page.waitForFunction(() => window.__NEON__.state === 'playing');
  await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.run.protectedUntil = 0;
    const o = s.obstacles.spawn({ x: s.player.x, y: s.player.y, vx: 0, vy: 1 }, s.run.time - 2);
    o.body.enable = true;
  });
  await expect(page.getByRole('button', { name: /TRY AGAIN/ })).toBeVisible();
  await page.getByRole('button', { name: /TRY AGAIN/ }).click();
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.ended)).toBe(false);
  expect(await page.evaluate(() => window.__NEON__.scene.obstacles.active().length)).toBe(0);
  const restartedY = await page.evaluate(() => window.__NEON__.scene.player.y);
  await page.keyboard.down('ArrowUp');
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.player.y)).toBeLessThan(restartedY - 20);
  await page.keyboard.up('ArrowUp');
  expect(errors).toEqual([]);
});

test('orbs score and hazards spawn with advance warning', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.collectibles.spawn({ x: s.player.x, y: s.player.y }, s.run.time);
  });
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.orbs)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.score)).toBeGreaterThanOrEqual(25);
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.obstacles.active().length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => {
    const s = window.__NEON__.scene, obstacle = s.obstacles.active()[0];
    return obstacle.armedAt > s.run.time && !obstacle.body.enable;
  })).toBe(true);
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.obstacles.active().some((o) => o.body.enable))).toBe(true);
});

test('responsive presentation retains fixed arena physics', async ({ page }) => {
  await start(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const dimensions = await page.evaluate(() => ({
    logical: window.__NEON__.game.config.width,
    bounds: document.querySelector('#arena-wrap').getBoundingClientRect().toJSON(),
    viewport: window.innerWidth,
  }));
  expect(dimensions.logical).toBe(720);
  expect(dimensions.bounds.width).toBeLessThanOrEqual(dimensions.viewport);
  expect(Math.abs(dimensions.bounds.width - dimensions.bounds.height)).toBeLessThan(2);
});

test('phase warnings, inversion, speed ramp, and drift operate', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { window.__NEON__.scene.run.time = 17.2; });
  await expect(page.locator('#phase-banner')).toContainText('INVERSION IN');
  await page.evaluate(() => { window.__NEON__.scene.run.time = 20.1; });
  await expect(page.locator('#phase')).toContainText('INVERSION');
  const x = await page.evaluate(() => window.__NEON__.scene.player.x);
  await page.keyboard.down('KeyD');
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.player.x)).toBeLessThan(x - 15);
  await page.keyboard.up('KeyD');
  await page.evaluate(() => { window.__NEON__.scene.run.time = 40.1; });
  await expect(page.locator('#phase')).toContainText('SURGE');
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.speedMultiplier)).toBeGreaterThan(1.05);
  await page.evaluate(() => { window.__NEON__.scene.run.time = 60.1; });
  await expect(page.locator('#phase')).toContainText('DRIFT');
  expect(await page.evaluate(() => window.__NEON__.scene.run.protectedUntil > window.__NEON__.scene.run.time)).toBe(true);
  const acceleration = await page.evaluate(() => {
    const s = window.__NEON__.scene, sprite = s.player.sprite;
    sprite.setVelocity(0, 0);
    s.player.update({ x: 1, y: 0 }, 1 / 60, s.run, { id: 'blue' });
    const normal = sprite.body.velocity.x;
    sprite.setVelocity(0, 0);
    s.player.update({ x: 1, y: 0 }, 1 / 60, s.run, { id: 'purple' });
    return { normal, drift: sprite.body.velocity.x };
  });
  expect(acceleration.drift).toBeGreaterThan(0);
  expect(acceleration.drift).toBeLessThan(acceleration.normal / 2);
});

test('shield, magnet, and pulse have real gameplay effects', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.powerups.spawn(s.player, 'shield', s.run.time);
  });
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.shieldUntil)).toBeGreaterThan(0);
  await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.run.protectedUntil = 0;
    const o = s.obstacles.spawn({ x: s.player.x, y: s.player.y, vx: 0, vy: 1 }, s.run.time - 2);
    o.body.enable = true;
  });
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.shieldUntil)).toBe(0);
  expect(await page.evaluate(() => window.__NEON__.state)).toBe('playing');
  await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.powerups.spawn(s.player, 'magnet', s.run.time);
  });
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.magnetUntil)).toBeGreaterThan(0);
  const orbsBefore = await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.collectibles.spawn({ x: s.player.x + 100, y: s.player.y }, s.run.time);
    return s.run.orbs;
  });
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.run.orbs)).toBeGreaterThan(orbsBefore);
  await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.obstacles.spawn({ x: s.player.x + 80, y: s.player.y, vx: 0, vy: 1 }, s.run.time);
  });
  await page.keyboard.press('Space');
  expect(await page.evaluate(() => window.__NEON__.scene.run.pulseReadyAt)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__NEON__.scene.obstacles.active().length)).toBe(0);
});

test('mobile joystick moves and pointer cancellation clears input', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await start(page);
  const position = await page.evaluate(() => window.__NEON__.scene.player.x);
  const joystick = page.locator('#joystick');
  await expect(joystick).toBeVisible();
  const rect = await joystick.boundingBox();
  await page.mouse.move(rect.x + rect.width / 2 + 30, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.player.x)).toBeGreaterThan(position + 10);
  await page.mouse.up();
  expect(await page.evaluate(() => window.__NEON__.input.touch)).toEqual({ x: 0, y: 0 });
  await page.getByRole('button', { name: 'Activate pulse' }).tap();
  expect(await page.evaluate(() => window.__NEON__.scene.run.pulseReadyAt)).toBeGreaterThan(0);
  await context.close();
});

test('instructions and every settings control return to the correct screen', async ({ page }) => {
  await page.goto('/');
  await page.locator('.menu-links').getByRole('button', { name: 'HOW TO PLAY' }).click();
  await expect(page.getByRole('heading', { name: 'FIND YOUR FLOW.' })).toBeVisible();
  await page.getByRole('button', { name: /GOT IT/ }).click();
  await page.locator('.menu-links').getByRole('button', { name: 'SETTINGS' }).click();
  await page.locator('[data-setting="sound"]').uncheck();
  await page.locator('[data-setting="music"]').uncheck();
  await page.locator('[data-setting="reducedMotion"]').check();
  await page.locator('[data-setting="leftHanded"]').check();
  await page.getByLabel('Visual effects', { exact: true }).selectOption('low');
  expect(await page.evaluate(() => window.__NEON__.settings)).toMatchObject({ sound: false, music: false, reducedMotion: true, leftHanded: true, quality: 'low' });
  await page.getByRole('button', { name: /DONE/ }).click();
  await page.getByRole('button', { name: /LET'S PLAY/ }).click();
  await page.keyboard.press('Escape');
  await page.locator('#overlay').getByRole('button', { name: 'SETTINGS' }).click();
  await page.getByRole('button', { name: /DONE/ }).click();
  await expect(page.getByRole('button', { name: 'RESUME →' })).toBeVisible();
});

test('resize pauses safely and does not mutate the world dimensions', async ({ page }) => {
  await start(page);
  await page.setViewportSize({ width: 900, height: 700 });
  await expect(page.getByRole('button', { name: 'RESUME →' })).toBeVisible();
  expect(await page.evaluate(() => window.__NEON__.game.config.width)).toBe(720);
});

test('original audio starts on gesture and visual effects remain bounded', async ({ page }) => {
  await start(page);
  await expect.poll(() => page.evaluate(() => window.__NEON__.audio.context?.state)).toBe('running');
  await expect.poll(() => page.evaluate(() => window.__NEON__.audio.beat)).toBeGreaterThan(0);
  await page.keyboard.press('Space');
  const effects = await page.evaluate(() => ({
    ring: window.__NEON__.scene.effects.pulseAge < 0.45,
    pool: window.__NEON__.scene.effects.particles.length,
    active: window.__NEON__.scene.effects.particles.filter((p) => p.sprite.visible).length,
    voices: window.__NEON__.audio.voices.size,
  }));
  expect(effects.ring).toBe(true);
  expect(effects.pool).toBe(96);
  expect(effects.active).toBeLessThanOrEqual(96);
  expect(effects.voices).toBeLessThanOrEqual(48);
});

test('best scores and settings survive refresh', async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const app = window.__NEON__;
    app.updateSetting('music', false);
    app.updateSetting('quality', 'low');
    app.scene.run.time = 123;
    app.scene.endRun();
  });
  await expect(page.getByRole('button', { name: /TRY AGAIN/ })).toBeVisible();
  const best = await page.evaluate(() => window.__NEON__.best);
  expect(best).toBeGreaterThanOrEqual(1230);
  await page.reload();
  await page.getByRole('button', { name: /LET'S PLAY/ }).waitFor();
  expect(await page.evaluate(() => window.__NEON__.best)).toBe(best);
  expect(await page.evaluate(() => window.__NEON__.settings)).toMatchObject({ music: false, quality: 'low' });
});

test('corrupt or blocked storage does not block gameplay', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('neon-shift:v1', '{invalid json'));
  await start(page);
  expect(await page.evaluate(() => window.__NEON__.best)).toBe(0);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.reload();
  await page.getByRole('button', { name: /LET'S PLAY/ }).click();
  await page.waitForFunction(() => window.__NEON__?.scene.run);
  expect(await page.evaluate(() => window.__NEON__.storage.available)).toBe(false);
  expect(await page.evaluate(() => window.__NEON__.state)).toBe('playing');
});

test('touch supports simultaneous movement and ability use, including cancellation', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await start(page);
  const cdp = await context.newCDPSession(page);
  const joystick = await page.locator('#joystick').boundingBox();
  const pulse = await page.locator('#pulse-button').boundingBox();
  const touches = [
    { x: joystick.x + joystick.width / 2 + 30, y: joystick.y + joystick.height / 2, id: 1 },
    { x: pulse.x + pulse.width / 2, y: pulse.y + pulse.height / 2, id: 2 },
  ];
  const initial = await page.evaluate(() => window.__NEON__.scene.player.x);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touches });
  await expect.poll(() => page.evaluate(() => window.__NEON__.scene.player.x)).toBeGreaterThan(initial + 10);
  expect(await page.evaluate(() => window.__NEON__.scene.run.pulseReadyAt)).toBeGreaterThan(0);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  expect(await page.evaluate(() => window.__NEON__.input.touch)).toEqual({ x: 0, y: 0 });
  await context.close();
});

test('small portrait and landscape touch layouts keep arena and controls in view', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/');
  for (const viewport of [{ width: 360, height: 640 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await expect(page.getByRole('button', { name: /LET'S PLAY/ })).toBeVisible();
    const layout = await page.evaluate(() => ({
      width: window.innerWidth, height: window.innerHeight,
      arena: document.querySelector('#arena-wrap').getBoundingClientRect().toJSON(),
      joystick: document.querySelector('#joystick').getBoundingClientRect().toJSON(),
      pulse: document.querySelector('#pulse-button').getBoundingClientRect().toJSON(),
      scroll: document.documentElement.scrollWidth,
    }));
    expect(layout.scroll).toBeLessThanOrEqual(layout.width);
    for (const rect of [layout.arena, layout.joystick, layout.pulse]) {
      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.right).toBeLessThanOrEqual(layout.width);
      expect(rect.bottom).toBeLessThanOrEqual(layout.height);
    }
    await page.screenshot({ path: `test-results/mobile-${viewport.width}.png` });
  }
  await context.close();
});

test('compact desktop layout fits the full arena and HUD without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 912, height: 722 });
  await page.goto('/');
  await page.getByRole('button', { name: /LET'S PLAY/ }).waitFor();
  const layout = await page.evaluate(() => ({
    arena: document.querySelector('#arena-wrap').getBoundingClientRect().toJSON(),
    status: document.querySelector('.under-arena').getBoundingClientRect().toJSON(),
    width: innerWidth, height: innerHeight,
    pageHeight: document.documentElement.scrollHeight,
    menuHeight: document.querySelector('.screen').clientHeight,
    menuContent: document.querySelector('.screen').scrollHeight,
  }));
  expect(layout.status.bottom).toBeLessThanOrEqual(layout.height);
  expect(layout.pageHeight).toBeLessThanOrEqual(layout.height + 2);
  expect(layout.arena.right).toBeLessThanOrEqual(layout.width);
  expect(layout.menuContent).toBeLessThanOrEqual(layout.menuHeight + 1);
});

test('repeated completed runs do not accumulate scenes, particles or colliders', async ({ page }) => {
  test.setTimeout(60000);
  await start(page);
  const counts = [];
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.__NEON__.scene.endRun());
    await page.getByRole('button', { name: /TRY AGAIN/ }).click();
    await page.waitForFunction(() => !window.__NEON__.scene.run.ended);
    await page.waitForFunction(() => window.__NEON__.scene.physics.world.colliders.length >= 3);
    counts.push(await page.evaluate(() => ({
      children: window.__NEON__.scene.children.length
        - window.__NEON__.scene.obstacles.group.getChildren().length
        - window.__NEON__.scene.collectibles.group.getChildren().length
        - window.__NEON__.scene.powerups.group.getChildren().length,
      colliders: window.__NEON__.scene.physics.world.colliders.length,
      particles: window.__NEON__.scene.effects.particles.length,
    })));
  }
  expect(new Set(counts.map((c) => c.children)).size).toBe(1);
  expect(counts.map((c) => c.colliders)).toEqual(Array(12).fill(3));
  expect(counts.every((c) => c.particles === 96)).toBe(true);
});

test('a long frame pauses instead of advancing unseen hazards', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const app = window.__NEON__, before = app.scene.run.time;
    app.scene.update(0, 1000);
    return { before, after: app.scene.run.time, state: app.state };
  });
  expect(result.after).toBe(result.before);
  expect(result.state).toBe('paused');
});

test('fixed-step clocks agree at 30 and 60 FPS', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const scene = window.__NEON__.scene;
    scene.scene.pause();
    scene.obstacles.nextSpawn = Infinity;
    scene.collectibles.nextSpawn = Infinity;
    scene.powerups.nextSpawn = Infinity;
    scene.run.time = 0;
    scene.accumulator = 0;
    for (let i = 0; i < 60; i++) scene.update(0, 1000 / 60);
    const sixty = scene.run.time;
    scene.run.time = 0;
    scene.accumulator = 0;
    for (let i = 0; i < 30; i++) scene.update(0, 1000 / 30);
    return { sixty, thirty: scene.run.time };
  });
  expect(result.sixty).toBeCloseTo(1, 4);
  expect(result.thirty).toBeCloseTo(result.sixty, 4);
});

test('visibility loss clears input and never auto-resumes', async ({ page }) => {
  await start(page);
  await page.keyboard.down('KeyW');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.evaluate(() => window.__NEON__.state)).toBe('paused');
  expect(await page.evaluate(() => window.__NEON__.input.keys.size)).toBe(0);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.evaluate(() => window.__NEON__.state)).toBe('paused');
  await page.keyboard.up('KeyW');
});

test('later hazard types activate and pooled objects respect caps', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const s = window.__NEON__.scene;
    s.scene.pause();
    for (let i = 0; i < 30; i++) s.obstacles.spawn({ type: i % 2 ? 'zone' : 'shard', x: 100 + i, y: 100, vx: 0, vy: 0 }, 0);
    s.run.time = 2;
    s.obstacles.update(s.run, s.difficulty.values(200), false);
    return {
      count: s.obstacles.active().length,
      zonesActive: s.obstacles.active().filter((o) => o.hazardType === 'zone' && o.body.enable).length,
    };
  });
  expect(result.count).toBe(16);
  expect(result.zonesActive).toBe(8);
});

test('five-minute simulated session cycles all phases without unbounded objects', async ({ page }) => {
  test.setTimeout(60000);
  await start(page);
  const result = await page.evaluate(() => {
    const app = window.__NEON__, scene = app.scene;
    scene.scene.pause();
    scene.run.protectedUntil = 1e9; // Stability soak, not a test of death fairness.
    app.input.vector = () => ({ x: Math.cos(scene.run.time * 0.7), y: Math.sin(scene.run.time * 0.7) });
    const phases = new Set();
    let maxHazards = 0;
    for (let frame = 0; frame < 60 * 300; frame++) {
      scene.update(frame * 1000 / 60, 1000 / 60);
      phases.add(scene.phases.current.id);
      maxHazards = Math.max(maxHazards, scene.obstacles.active().length);
    }
    return {
      time: scene.run.time, phases: [...phases], maxHazards,
      obstaclePool: scene.obstacles.group.getChildren().length,
      orbPool: scene.collectibles.group.getChildren().length,
      powerPool: scene.powerups.group.getChildren().length,
      x: scene.player.x, y: scene.player.y, score: scene.run.score,
    };
  });
  expect(result.time).toBeGreaterThanOrEqual(299.9);
  expect(result.phases.sort()).toEqual(['blue', 'purple', 'red', 'yellow']);
  expect(result.maxHazards).toBeLessThanOrEqual(16);
  expect(result.obstaclePool).toBeLessThanOrEqual(16);
  expect(result.orbPool).toBeLessThanOrEqual(12);
  expect(result.powerPool).toBeLessThanOrEqual(2);
  expect(result.x).toBeGreaterThanOrEqual(33);
  expect(result.x).toBeLessThanOrEqual(687);
  expect(result.y).toBeGreaterThanOrEqual(33);
  expect(result.y).toBeLessThanOrEqual(687);
  expect(result.score).toBeGreaterThanOrEqual(2999);
});
