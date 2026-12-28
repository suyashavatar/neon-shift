import { between } from '../utils/random.js';
import { distance } from '../utils/math.js';

export class CollectibleManager {
  constructor(scene, rng) {
    this.scene = scene;
    this.rng = rng;
    this.group = scene.physics.add.group({ maxSize: 12, allowGravity: false, immovable: true });
    this.nextSpawn = 0.3;
  }
  safePosition() {
    for (let i = 0; i < 15; i++) {
      const point = { x: between(this.rng, 70, 650), y: between(this.rng, 70, 650) };
      if (distance(point, this.scene.player) < 55) continue;
      const safe = this.scene.obstacles.active().every((o) => {
        for (const t of [0, 0.5, 1]) {
          if (distance(point, { x: o.x + o.baseVx * t, y: o.y + o.baseVy * t }) < 80) return false;
        }
        return true;
      });
      if (safe && this.group.getChildren().every((orb) => !orb.active || distance(orb, point) > 45)) return point;
    }
    return null;
  }
  update(state, dt) {
    if (state.time > this.nextSpawn) {
      this.nextSpawn = state.time + 1.8;
      const point = this.safePosition();
      if (point) this.spawn(point, state.time);
    }
    for (const orb of this.group.getChildren()) {
      if (!orb.active) continue;
      orb.setScale(0.9 + Math.sin(state.time * 3 + orb.x) * 0.1);
      if (state.time - orb.createdAt > 13) { orb.disableBody(true, true); continue; }
      if (state.magnetUntil > state.time && distance(orb, this.scene.player) < 160) {
        const dx = this.scene.player.x - orb.x;
        const dy = this.scene.player.y - orb.y;
        orb.x += dx * Math.min(1, dt * 5);
        orb.y += dy * Math.min(1, dt * 5);
        orb.body.reset(orb.x, orb.y);
      }
    }
  }
  spawn(point, time) {
    const orb = this.group.get(point.x, point.y, 'orb');
    if (!orb) return null;
    orb.enableBody(true, point.x, point.y, true, true).setDepth(3).setScale(1);
    orb.body.setCircle(10, 22, 22);
    orb.createdAt = time;
    return orb;
  }
}
