export class PowerUpManager {
  constructor(scene, rng) {
    this.scene = scene;
    this.rng = rng;
    this.nextSpawn = 8;
    this.nextType = 'shield';
    this.group = scene.physics.add.group({ maxSize: 2, allowGravity: false, immovable: true });
    scene.physics.add.overlap(scene.player.sprite, this.group, (_, pickup) => this.collect(pickup));
  }
  update(state) {
    if (state.time >= this.nextSpawn) {
      this.nextSpawn = state.time + 12 + this.rng() * 4;
      const point = this.scene.collectibles.safePosition();
      if (point) this.spawn(point, this.nextType, state.time);
      this.nextType = this.nextType === 'shield' ? 'magnet' : 'shield';
    }
    for (const pickup of this.group.getChildren()) {
      if (!pickup.active) continue;
      pickup.setAlpha(0.8 + Math.sin(state.time * 4) * 0.2);
      if (state.time - pickup.createdAt > 11) pickup.disableBody(true, true);
    }
  }
  spawn(point, type, time) {
    const pickup = this.group.get(point.x, point.y, type);
    if (!pickup) return null;
    pickup.enableBody(true, point.x, point.y, true, true).setTexture(type).setScale(1).setDepth(4);
    pickup.body.setCircle(15, 17, 17);
    pickup.powerType = type;
    pickup.createdAt = time;
    return pickup;
  }
  collect(pickup) {
    const state = this.scene.run;
    if (state.ended || !pickup.active || this.scene.app.state !== 'playing') return;
    pickup.disableBody(true, true);
    if (pickup.powerType === 'shield') state.shieldUntil = state.time + 10;
    else state.magnetUntil = state.time + 8;
    this.scene.app.audio?.effect('powerup');
    this.scene.effects?.burst(pickup.x, pickup.y, pickup.powerType === 'shield' ? 0x82bdff : 0xc199ff, 12);
  }
}
