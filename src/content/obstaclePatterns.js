import { between } from '../utils/random.js';

export function makeShard(rng, player, speed) {
  const side = Math.floor(rng() * 4);
  const along = between(rng, 55, 665);
  const x = side === 0 ? 16 : side === 1 ? 704 : along;
  const y = side === 2 ? 16 : side === 3 ? 704 : along;
  const targetX = player.x + between(rng, -120, 120);
  const targetY = player.y + between(rng, -120, 120);
  const angle = Math.atan2(targetY - y, targetX - x);
  return { type: 'shard', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: 13 };
}

export function makeSweep(rng, speed) {
  const horizontal = rng() < 0.5;
  const direction = rng() < 0.5 ? 1 : -1;
  const gap = between(rng, 150, 570);
  const list = [];
  for (const along of [90, 225, 360, 495, 630]) {
    if (Math.abs(along - gap) < 125) continue;
    list.push({
      type: 'shard',
      x: horizontal ? (direction > 0 ? 16 : 704) : along,
      y: horizontal ? along : (direction > 0 ? 16 : 704),
      vx: horizontal ? direction * speed : 0,
      vy: horizontal ? 0 : direction * speed,
      radius: 13,
    });
  }
  return list;
}

export function makePulseZone(rng) {
  return { type: 'zone', x: between(rng, 85, 635), y: between(rng, 85, 635), vx: 0, vy: 0, radius: 31 };
}
