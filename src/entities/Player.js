import { ARENA, PLAYER } from '../config/gameConfig.js';

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.sprite = scene.physics.add.image(360, 360, 'core').setDepth(10);
    this.sprite.body.setCircle(PLAYER.radius, 32 - PLAYER.radius, 32 - PLAYER.radius);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.body.setBoundsRectangle(new PhaserBounds());
    this.ring = scene.add.graphics().setDepth(11);
  }
  update(input, dt, state, phase = { id: 'blue' }) {
    let x = input.x;
    let y = input.y;
    if (phase.id === 'red') { x = -x; y = -y; }
    const drift = phase.id === 'purple';
    const smoothing = 1 - Math.exp(-dt * (drift ? (x || y ? 3.2 : 5.5) : 24));
    const velocity = this.sprite.body.velocity;
    this.sprite.setVelocity(
      velocity.x + (x * PLAYER.speed - velocity.x) * smoothing,
      velocity.y + (y * PLAYER.speed - velocity.y) * smoothing,
    );
    this.sprite.setRotation(Math.atan2(velocity.y, velocity.x));
    this.ring.clear();
    const shield = state.shieldUntil > state.time;
    const protectedNow = state.protectedUntil > state.time;
    if (shield || protectedNow) {
      this.ring.lineStyle(1.5, shield ? 0x82bdff : 0x60f5df, protectedNow ? 0.45 + Math.sin(state.time * 12) * 0.2 : 0.8);
      this.ring.strokeCircle(this.sprite.x, this.sprite.y, shield ? 22 : 18);
    }
    this.sprite.setAlpha(protectedNow ? 0.7 + Math.sin(state.time * 12) * 0.25 : 1);
  }
  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
}

// A rectangle-shaped object is sufficient for Arcade's custom bounds.
class PhaserBounds {
  constructor() {
    this.x = ARENA.inset;
    this.y = ARENA.inset;
    this.width = ARENA.size - ARENA.inset * 2;
    this.height = this.width;
  }
  get left() { return this.x; }
  get right() { return this.x + this.width; }
  get top() { return this.y; }
  get bottom() { return this.y + this.height; }
}
