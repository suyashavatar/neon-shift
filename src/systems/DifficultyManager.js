import { clamp } from '../utils/math.js';

export class DifficultyManager {
  values(time) {
    const progress = clamp((time - 5) / 180, 0, 1);
    return {
      speed: 95 + progress * 65,
      interval: 1.65 - progress * 0.8,
      cap: Math.floor(7 + progress * 9),
      tier: progress < 0.25 ? 1 : progress < 0.65 ? 2 : 3,
    };
  }
}
