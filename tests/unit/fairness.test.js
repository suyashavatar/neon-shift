import { describe, expect, it } from 'vitest';
import { hasEscapeRoute, segmentDistanceSquared } from '../../src/utils/reachability.js';
import { createRandom } from '../../src/utils/random.js';
import { SpawnDirector } from '../../src/systems/SpawnDirector.js';
import { PHASES } from '../../src/content/phaseDefinitions.js';
import { DifficultyManager } from '../../src/systems/DifficultyManager.js';

describe('fairness guards', () => {
  it('checks swept segments rather than endpoints alone', () => {
    expect(segmentDistanceSquared(-10, 0, 10, 0)).toBe(0);
    expect(segmentDistanceSquared(-10, 5, 10, 5)).toBe(25);
  });
  it('accepts open space and rejects a fully covered player', () => {
    expect(hasEscapeRoute({ x: 360, y: 360 }, [])).toBe(true);
    expect(hasEscapeRoute({ x: 360, y: 360 }, [{ x: 360, y: 360, vx: 0, vy: 0, radius: 400 }])).toBe(false);
  });
  it('does not treat a pending zone as active before its warning ends', () => {
    expect(hasEscapeRoute({ x: 360, y: 360 }, [{ x: 360, y: 360, vx: 0, vy: 0, radius: 31, armedIn: 1.5 }])).toBe(true);
  });
  it('retains escape space across seeded candidate patterns and capped difficulties', () => {
    const difficulty = new DifficultyManager();
    for (let seed = 0; seed < 80; seed++) {
      const director = new SpawnDirector(createRandom(seed));
      const player = { x: 120 + seed % 5 * 100, y: 120 + seed % 4 * 100 };
      const values = difficulty.values(seed * 4);
      const pattern = director.pattern(player, values, [], 1.35);
      expect(pattern.length).toBeLessThanOrEqual(values.cap);
      for (const hazard of pattern) expect(director.isSafe(hazard, player, [])).toBe(true);
    }
  });
  it('provides four textually distinguishable phases', () => {
    expect(PHASES.map((p) => p.id)).toEqual(['blue', 'red', 'yellow', 'purple']);
    expect(new Set(PHASES.map((p) => p.symbol)).size).toBe(4);
  });
});
