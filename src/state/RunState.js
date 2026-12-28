import { BALANCE } from '../config/gameConfig.js';

export class RunState {
  constructor(seed = Date.now()) {
    this.seed = seed;
    this.time = 0;
    this.orbs = 0;
    this.ended = false;
    this.shieldUntil = 0;
    this.magnetUntil = 0;
    this.protectedUntil = 2;
    this.pulseReadyAt = 0;
    this.phaseIndex = 0;
  }
  get score() {
    return Math.floor(this.time * BALANCE.survivalPoints) + this.orbs * BALANCE.orbPoints;
  }
  collectOrb() { if (!this.ended) this.orbs++; }
  finish() {
    if (this.ended) return null;
    this.ended = true;
    return { score: this.score, time: this.time, orbs: this.orbs, seed: this.seed };
  }
}
