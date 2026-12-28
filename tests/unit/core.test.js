import { describe, expect, it } from 'vitest';
import { normalize, formatTime } from '../../src/utils/math.js';
import { createRandom } from '../../src/utils/random.js';
import { RunState } from '../../src/state/RunState.js';
import { DifficultyManager } from '../../src/systems/DifficultyManager.js';
import { SpawnDirector } from '../../src/systems/SpawnDirector.js';

describe('core gameplay rules', () => {
  it('normalizes diagonal movement and retains analogue magnitude', () => {
    expect(Math.hypot(...Object.values(normalize(1, 1)))).toBeCloseTo(1);
    expect(normalize(0.3, 0)).toEqual({ x: 0.3, y: 0 });
  });
  it('formats survival time', () => { expect(formatTime(125.9)).toBe('02:05'); });
  it('uses reproducible non-constant random sequences', () => {
    const a = createRandom(42), b = createRandom(42);
    const values = Array.from({ length: 10 }, () => a());
    expect(values).toEqual(Array.from({ length: 10 }, () => b()));
    expect(new Set(values).size).toBe(10);
  });
  it('scores active time and orbs, and ends only once', () => {
    const run = new RunState(1);
    run.time = 12.5; run.collectOrb();
    expect(run.score).toBe(150);
    expect(run.finish().score).toBe(150);
    expect(run.finish()).toBeNull();
    run.collectOrb();
    expect(run.orbs).toBe(1);
  });
  it('caps difficulty', () => {
    const manager = new DifficultyManager();
    expect(manager.values(10000)).toEqual(manager.values(185));
    expect(manager.values(185).cap).toBeLessThanOrEqual(16);
  });
  it('rejects spawns too close to the player', () => {
    const director = new SpawnDirector(createRandom(42));
    expect(director.isSafe({ x: 360, y: 350, vx: 100, vy: 0 }, { x: 360, y: 360 }, [])).toBe(false);
    expect(director.candidate({ x: 360, y: 360 }, 100, [])).not.toBeNull();
  });
});
