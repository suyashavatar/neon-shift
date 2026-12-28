import Phaser from 'phaser';
import { Player } from '../entities/Player.js';
import { RunState } from '../state/RunState.js';
import { createRandom } from '../utils/random.js';
import { DifficultyManager } from '../systems/DifficultyManager.js';
import { SpawnDirector } from '../systems/SpawnDirector.js';
import { ObstacleManager } from '../systems/ObstacleManager.js';
import { CollectibleManager } from '../systems/CollectibleManager.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { PhaseManager } from '../systems/PhaseManager.js';
import { PowerUpManager } from '../systems/PowerUpManager.js';
import { AbilityController } from '../systems/AbilityController.js';
import { EffectsManager } from '../systems/EffectsManager.js';

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }
  create() {
    this.app = this.registry.get('app');
    this.run = new RunState();
    this.rng = createRandom(this.run.seed);
    this.speedMultiplier = 1;
    this.accumulator = 0;
    this.difficultyTime = 0;
    // Own the single simulation clock: bounded fixed steps for both rules and physics.
    this.physics.disableUpdate();
    this.drawArena();
    this.player = new Player(this);
    this.effects = new EffectsManager(this);
    this.difficulty = new DifficultyManager();
    this.obstacles = new ObstacleManager(this, new SpawnDirector(this.rng));
    this.collectibles = new CollectibleManager(this, this.rng);
    this.powerups = new PowerUpManager(this, this.rng);
    this.abilities = new AbilityController(this);
    this.collisions = new CollisionSystem(this);
    this.phases = new PhaseManager(this);
    this.phaseBorder = this.add.graphics().setDepth(2);
    this.phases.applyVisuals();
    this.events.once('shutdown', () => { document.querySelector('#phase-banner').textContent = ''; });
    this.app.ui.hud.update(this.run);
  }
  drawArena() {
    const g = this.add.graphics();
    g.lineStyle(1, 0x152739, 0.65);
    for (let i = 0; i <= 720; i += 40) {
      g.lineBetween(i, 0, i, 720);
      g.lineBetween(0, i, 720, i);
    }
    g.lineStyle(1, 0x294352, 0.7).strokeRect(24, 24, 672, 672);
    g.lineStyle(1, 0x234052, 0.3).strokeCircle(360, 360, 90).strokeCircle(360, 360, 200);
    g.lineStyle(1, 0x4d7c89, 0.5);
    g.lineBetween(350, 360, 370, 360).lineBetween(360, 350, 360, 370);
    for (let i = 40; i < 720; i += 40) this.add.circle(i, 24, 1, 0x5e9aa3, 0.35);
  }
  update(_, delta) {
    if (this.run.ended) {
      this.effects.update(Math.min(delta / 1000, 0.05), null, this.run);
      this.app.audio.tick();
      return;
    }
    if (this.app.state !== 'playing') return;
    if (delta > 250) { this.app.pause(); return; }
    this.accumulator = Math.min(this.accumulator + delta / 1000, 4 / 60);
    const dt = 1 / 60;
    while (this.accumulator >= dt && !this.run.ended) {
      this.accumulator -= dt;
      this.simulate(dt);
      this.physics.world.singleStep();
    }
    this.effects.update(Math.min(delta / 1000, 0.05), this.player, this.run);
    this.app.ui.hud.update(this.run, this.phases.current);
    this.app.audio.tick();
  }
  simulate(dt) {
    this.run.time += dt;
    const canSpawn = this.phases.update(this.run, dt);
    if (canSpawn) this.difficultyTime += dt;
    this.speedMultiplier = this.phases.multiplier;
    this.player.update(this.app.input.vector(), dt, this.run, this.phases.current);
    this.obstacles.update(this.run, this.difficulty.values(this.difficultyTime), canSpawn, this.speedMultiplier);
    this.collectibles.update(this.run, dt);
    this.powerups.update(this.run);
  }
  pulse() {
    return this.abilities.pulse();
  }
  endRun() {
    const result = this.run.finish();
    if (!result) return;
    this.physics.pause();
    this.effects.burst(this.player.x, this.player.y, 0xff7b9d, 25);
    this.player.sprite.setAlpha(0.3);
    this.player.ring.clear();
    if (!this.app.settings.reducedMotion) this.cameras.main.shake(110, 0.002);
    this.app.audio.effect('death');
    this.app.ui.hud.update(this.run);
    this.app.finish(result);
  }
}
