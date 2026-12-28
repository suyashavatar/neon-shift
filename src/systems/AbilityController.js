import { BALANCE } from '../config/gameConfig.js';

export class AbilityController {
  constructor(scene) { this.scene = scene; }
  pulse() {
    const scene = this.scene;
    if (scene.run.ended || scene.app.state !== 'playing' || scene.run.time < scene.run.pulseReadyAt) return false;
    scene.run.pulseReadyAt = scene.run.time + BALANCE.pulseCooldown;
    scene.run.protectedUntil = Math.max(scene.run.protectedUntil, scene.run.time + 0.25);
    scene.obstacles.clearNear(scene.player, BALANCE.pulseRadius);
    scene.effects?.pulse(scene.player.x, scene.player.y);
    scene.app.audio.effect('pulse');
    return true;
  }
}
