export function createTextures(scene) {
  const circle = (key, radius, color, glow = false) => {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    if (glow) {
      for (let r = 30; r > radius; r -= 3) {
        g.fillStyle(color, 0.025).fillCircle(32, 32, r);
      }
    }
    g.fillStyle(color, 1).fillCircle(32, 32, radius);
    g.generateTexture(key, 64, 64);
    g.destroy();
  };
  circle('core', 10, 0xd9fff9, true);
  circle('orb', 5, 0x60f5df, true);
  circle('dot', 3, 0xffffff);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xff477e, 0.14).fillTriangle(32, 1, 61, 59, 3, 59);
  g.lineStyle(2, 0xff5b89, 1).strokeTriangle(32, 9, 53, 52, 11, 52);
  g.fillStyle(0xff8cac).fillTriangle(32, 22, 40, 42, 24, 42);
  g.generateTexture('shard', 64, 64);
  g.clear();
  g.lineStyle(2, 0x72b6ff).strokeCircle(32, 32, 15);
  g.lineStyle(2, 0xc9e5ff).strokePoints([{ x: 25, y: 24 }, { x: 39, y: 24 }, { x: 38, y: 35 }, { x: 32, y: 42 }, { x: 26, y: 35 }], true);
  g.generateTexture('shield', 64, 64);
  g.clear();
  g.lineStyle(2, 0xd092ff).strokeCircle(32, 32, 15);
  g.lineStyle(3, 0xe4bdff).beginPath().moveTo(25, 24).lineTo(25, 33).arc(32, 33, 7, Math.PI, 0, true).lineTo(39, 24).strokePath();
  g.generateTexture('magnet', 64, 64);
  g.clear();
  g.fillStyle(0xff477e, 0.15).fillCircle(32, 32, 24);
  g.lineStyle(2, 0xff7194, 0.9).strokeCircle(32, 32, 23);
  g.lineStyle(1.5, 0xffa6bd).lineBetween(22, 22, 42, 42).lineBetween(42, 22, 22, 42);
  g.generateTexture('zone', 64, 64);
  g.destroy();
}
