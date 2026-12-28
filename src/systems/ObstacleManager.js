import { BALANCE } from '../config/gameConfig.js';

export class ObstacleManager {
  constructor(scene, director) {
    this.scene = scene;
    this.director = director;
    this.group = scene.physics.add.group({ maxSize: BALANCE.maxObstacles, allowGravity: false, immovable: true });
    this.warningGraphics = scene.add.graphics().setDepth(4);
    this.nextSpawn = 2;
  }
  active() { return this.group.getChildren().filter((o) => o.active); }
  update(state, difficulty, canSpawn = true, speedMultiplier = 1) {
    const active = this.active();
    if (canSpawn && state.time >= this.nextSpawn && active.length < difficulty.cap) {
      this.nextSpawn = state.time + difficulty.interval;
      const existing = active.map((o) => ({ x: o.x, y: o.y, vx: o.baseVx * speedMultiplier / o.spawnMultiplier, vy: o.baseVy * speedMultiplier / o.spawnMultiplier, radius: o.hazardRadius, armedIn: Math.max(0, o.armedAt - state.time), expiresIn: o.expiresAt - state.time }));
      const pattern = this.director.pattern(this.scene.player, difficulty, existing, speedMultiplier);
      for (const candidate of pattern) this.spawn(candidate, state.time);
    }
    const g = this.warningGraphics.clear();
    for (const obstacle of this.active()) {
      if (obstacle.armedAt > state.time) {
        const progress = 1 - (obstacle.armedAt - state.time) / obstacle.warningDuration;
        g.lineStyle(1, 0xff608a, 0.25 + progress * 0.6).strokeCircle(obstacle.x, obstacle.y, obstacle.hazardType === 'zone' ? 45 - progress * 12 : 25 - progress * 9);
        const a = Math.atan2(obstacle.baseVy, obstacle.baseVx);
        if (obstacle.hazardType !== 'zone') g.lineStyle(1, 0xff608a, 0.3).lineBetween(obstacle.x, obstacle.y, obstacle.x + Math.cos(a) * 85, obstacle.y + Math.sin(a) * 85);
        obstacle.body.enable = false;
        obstacle.setAlpha(0.25 + progress * 0.35);
      } else {
        obstacle.body.enable = true;
        obstacle.setAlpha(1).setVelocity(obstacle.baseVx * speedMultiplier / obstacle.spawnMultiplier, obstacle.baseVy * speedMultiplier / obstacle.spawnMultiplier);
      }
      if (obstacle.hazardType === 'zone' && obstacle.body.enable) obstacle.rotation += 0.005;
      if (obstacle.x < -45 || obstacle.x > 765 || obstacle.y < -45 || obstacle.y > 765 || state.time > obstacle.expiresAt) this.remove(obstacle);
    }
  }
  spawn(data, time) {
    const o = this.group.get(data.x, data.y, 'shard');
    if (!o) return null;
    o.enableBody(true, data.x, data.y, true, true);
    const zone = data.type === 'zone';
    o.setTexture(zone ? 'zone' : 'shard').setScale(zone ? 1.3 : 0.65).setDepth(5).setRotation(zone ? 0 : Math.atan2(data.vy, data.vx) + Math.PI / 2);
    o.body.setCircle(zone ? 24 : 19, zone ? 8 : 13, zone ? 8 : 13);
    o.setVelocity(0, 0);
    o.body.enable = false;
    const warning = zone ? 1.5 : BALANCE.spawnWarning;
    Object.assign(o, { baseVx: data.vx, baseVy: data.vy, armedAt: time + warning, createdAt: time, spawnMultiplier: this.scene.speedMultiplier || 1, warningDuration: warning, hazardType: zone ? 'zone' : 'shard', hazardRadius: zone ? 31 : 13, expiresAt: time + (zone ? 4 : 13) });
    return o;
  }
  remove(o) { o.disableBody(true, true); }
  clearNear(point, radius) {
    let count = 0;
    for (const o of this.active()) {
      if (Math.hypot(o.x - point.x, o.y - point.y) < radius) { this.remove(o); count++; }
    }
    return count;
  }
}
