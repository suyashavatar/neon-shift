export class CollisionSystem {
  constructor(scene) {
    this.scene = scene;
    scene.physics.add.overlap(scene.player.sprite, scene.obstacles.group, (_, obstacle) => this.hit(obstacle));
    scene.physics.add.overlap(scene.player.sprite, scene.collectibles.group, (_, orb) => {
      if (scene.run.ended || !orb.active || scene.app.state !== 'playing') return;
      orb.disableBody(true, true);
      scene.run.collectOrb();
      scene.effects?.burst(orb.x, orb.y, 0x60f5df, 8);
      scene.app.audio?.effect('orb');
    });
  }
  hit(obstacle) {
    const { scene } = this;
    const state = scene.run;
    if (state.ended || scene.app.state !== 'playing' || !obstacle.body.enable) return;
    if (state.protectedUntil > state.time) return;
    if (state.shieldUntil > state.time) {
      state.shieldUntil = 0;
      state.protectedUntil = state.time + 1;
      scene.obstacles.clearNear(scene.player, 90);
      scene.effects?.burst(scene.player.x, scene.player.y, 0x82bdff, 18);
      scene.app.audio?.effect('shield');
      return;
    }
    scene.endRun();
  }
}
