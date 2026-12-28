import { ARENA, PLAYER } from '../config/gameConfig.js';

export function segmentDistanceSquared(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / length)) : 0;
  return (x1 + t * dx) ** 2 + (y1 + t * dy) ** 2;
}

// Conservative bounded space-time search, run only when considering a spawn.
// It is a short-horizon guard, not a proof of safety for arbitrary future inputs.
export function hasEscapeRoute(player, hazards, { step = 0.24, steps = 10 } = {}) {
  const spacing = 40;
  let frontier = [{ x: player.x, y: player.y }];
  const playerRadius = PLAYER.radius + 10;
  const segmentSafe = (from, to, start, end) => hazards.every((h) => {
    if ((h.armedIn || 0) > end || (h.expiresIn ?? Infinity) < start) return true;
    const activeStart = Math.max(start, h.armedIn || 0);
    const activeEnd = Math.min(end, h.expiresIn ?? Infinity);
    const a = (activeStart - start) / step, b = (activeEnd - start) / step;
    const hx1 = h.x + h.vx * Math.max(0, activeStart - (h.armedIn || 0));
    const hy1 = h.y + h.vy * Math.max(0, activeStart - (h.armedIn || 0));
    const hx2 = h.x + h.vx * Math.max(0, activeEnd - (h.armedIn || 0));
    const hy2 = h.y + h.vy * Math.max(0, activeEnd - (h.armedIn || 0));
    const rx1 = from.x + (to.x - from.x) * a - hx1;
    const ry1 = from.y + (to.y - from.y) * a - hy1;
    const rx2 = from.x + (to.x - from.x) * b - hx2;
    const ry2 = from.y + (to.y - from.y) * b - hy2;
    return segmentDistanceSquared(rx1, ry1, rx2, ry2) > ((h.radius || 13) + playerRadius) ** 2;
  });
  for (let n = 0; n < steps; n++) {
    const next = new Map();
    for (const from of frontier) {
      const gx = Math.round(from.x / spacing), gy = Math.round(from.y / spacing);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const to = { x: (gx + ox) * spacing, y: (gy + oy) * spacing };
          if (to.x < ARENA.inset + PLAYER.radius || to.x > 720 - ARENA.inset - PLAYER.radius || to.y < ARENA.inset + PLAYER.radius || to.y > 720 - ARENA.inset - PLAYER.radius) continue;
          if (Math.hypot(to.x - from.x, to.y - from.y) > PLAYER.speed * step * 0.9) continue;
          const key = `${to.x},${to.y}`;
          if (!next.has(key) && segmentSafe(from, to, n * step, (n + 1) * step)) next.set(key, to);
        }
      }
    }
    if (!next.size) return false;
    frontier = [...next.values()];
  }
  return frontier.length >= 4;
}
