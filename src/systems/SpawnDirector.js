import { distance } from '../utils/math.js';
import { BALANCE } from '../config/gameConfig.js';
import { makeShard, makeSweep, makePulseZone } from '../content/obstaclePatterns.js';
import { hasEscapeRoute } from '../utils/reachability.js';

export class SpawnDirector {
  constructor(rng) { this.rng = rng; }
  candidate(player, speed, existing) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = makeShard(this.rng, player, speed);
      if (this.isSafe(candidate, player, existing)) return candidate;
    }
    return null;
  }
  pattern(player, difficulty, existing, multiplier) {
    const roll = this.rng();
    let list;
    if (difficulty.tier >= 2 && roll < 0.16) list = [makePulseZone(this.rng)];
    else if (difficulty.tier >= 2 && roll < 0.38) list = makeSweep(this.rng, difficulty.speed * multiplier);
    else {
      const shard = this.candidate(player, difficulty.speed * multiplier, existing);
      list = shard ? [shard] : [];
    }
    if (!list.length || existing.length + list.length > difficulty.cap) return [];
    if (!list.every((c) => this.isSafe(c, player, existing))) return [];
    const additions = list.map((c) => ({ ...c, armedIn: c.type === 'zone' ? 1.5 : BALANCE.spawnWarning, expiresIn: c.type === 'zone' ? 4 : 13 }));
    return hasEscapeRoute(player, [...existing, ...additions]) ? list : [];
  }
  isSafe(candidate, player, existing) {
    if (distance(candidate, player) < 230) return false;
    if (existing.some((o) => distance(o, candidate) < 65)) return false;
    if (!candidate.vx && !candidate.vy) return distance(candidate, player) > 230;
    const travelDistance = distance(candidate, player) - 25;
    return travelDistance / Math.hypot(candidate.vx, candidate.vy) + BALANCE.spawnWarning > 1.8;
  }
}
