export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.settings = scene.app.settings;
    this.particles = Array.from({ length: 96 }, () => ({
      sprite: scene.add.image(0, 0, 'dot').setDepth(8).setVisible(false),
      age: 0, life: 0, vx: 0, vy: 0, scale: 1,
    }));
    this.ring = scene.add.graphics().setDepth(7);
    this.pulseAge = 10;
    this.trailTimer = 0;
    this.halo = scene.add.graphics().setDepth(9);
    this.cursor = 0;
  }
  emit(x, y, color, vx, vy, life, scale) {
    const limit = this.settings.quality === 'low' ? 24 : 96;
    const particle = this.particles[this.cursor++ % limit];
    Object.assign(particle, { age: 0, life, vx, vy, scale });
    particle.sprite.setPosition(x, y).setTint(color).setAlpha(0.8).setScale(scale).setVisible(true);
  }
  burst(x, y, color, count) {
    const total = this.settings.reducedMotion ? 3 : this.settings.quality === 'low' ? Math.min(count, 6) : count;
    for (let i = 0; i < total; i++) {
      const angle = i / total * Math.PI * 2 + 0.3;
      const speed = 35 + (i % 3) * 30;
      this.emit(x, y, color, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.3 + (i % 3) * 0.1, 0.5 + (i % 2) * 0.25);
    }
  }
  pulse(x, y) {
    this.pulseX = x;
    this.pulseY = y;
    this.pulseAge = 0;
    this.burst(x, y, 0x7effe5, 22);
  }
  update(dt, player, run) {
    for (const particle of this.particles) {
      if (!particle.sprite.visible) continue;
      particle.age += dt;
      if (particle.age >= particle.life) { particle.sprite.setVisible(false); continue; }
      particle.sprite.x += particle.vx * dt;
      particle.sprite.y += particle.vy * dt;
      const remaining = 1 - particle.age / particle.life;
      particle.sprite.setAlpha(remaining * 0.8).setScale(particle.scale * (0.4 + remaining * 0.6));
    }
    this.halo.clear();
    if (player && !run.ended) {
      const speed = Math.hypot(player.sprite.body.velocity.x, player.sprite.body.velocity.y);
      const radius = 13 + (this.settings.reducedMotion ? 0 : Math.sin(run.time * 3) * 1.5);
      this.halo.lineStyle(1, 0x5ff5df, 0.5).strokeCircle(player.x, player.y, radius);
      this.halo.lineStyle(1, 0x5ff5df, 0.09).strokeCircle(player.x, player.y, radius + 8);
      this.trailTimer += dt;
      if (!this.settings.reducedMotion && speed > 30 && this.trailTimer > (this.settings.quality === 'low' ? 0.1 : 0.04)) {
        this.trailTimer = 0;
        this.emit(player.x, player.y, 0x60f5df, 0, 0, 0.23, 0.8);
      }
    }
    this.ring.clear();
    this.pulseAge += dt;
    if (this.pulseAge < 0.45) {
      const progress = this.pulseAge / 0.45;
      const radius = this.settings.reducedMotion ? 175 : 15 + progress * 160;
      this.ring.lineStyle(2, 0x80ffe6, (1 - progress) * 0.75).strokeCircle(this.pulseX, this.pulseY, radius);
      this.ring.lineStyle(8, 0x5ff5df, (1 - progress) * 0.05).strokeCircle(this.pulseX, this.pulseY, radius);
    }
  }
}
