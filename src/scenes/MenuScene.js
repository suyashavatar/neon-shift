import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }
  create() {
    const g = this.add.graphics();
    g.lineStyle(1, 0x1b2d42, 0.55);
    for (let i = 0; i <= 720; i += 40) {
      g.lineBetween(i, 0, i, 720);
      g.lineBetween(0, i, 720, i);
    }
    g.lineStyle(1, 0x27475a, 0.55).strokeCircle(360, 360, 160).strokeCircle(360, 360, 245);
    this.core = this.add.image(360, 65, 'core').setScale(1.5);
    this.shards = [];
    for (let i = 0; i < 9; i++) {
      this.shards.push(this.add.image(55 + (i * 157) % 620, 55 + (i * 211) % 620, i % 3 ? 'orb' : 'shard').setAlpha(0.5).setScale(i % 3 ? 1 : 0.7));
    }
  }
  update(time) {
    const app = this.registry.get('app');
    if (app.state === 'menu') app.audio?.tick();
    const reduced = app.settings?.reducedMotion;
    if (reduced) return;
    this.core.setScale(1.5 + Math.sin(time / 650) * 0.1);
    this.shards.forEach((s, i) => { s.y += Math.sin(time / 1200 + i) * 0.08; s.rotation += 0.001; });
  }
}
