import { PHASES } from '../content/phaseDefinitions.js';
import { BALANCE } from '../config/gameConfig.js';

export class PhaseManager {
  constructor(scene) {
    this.scene = scene;
    this.index = 0;
    this.lastCue = '';
    this.transitionAt = -10;
    this.multiplier = 1;
    this.bannerUntil = 0;
    this.applyVisuals();
  }
  get current() { return PHASES[this.index]; }
  update(state, dt) {
    const cycleIndex = Math.floor(state.time / BALANCE.phaseDuration);
    const nextIndex = cycleIndex % PHASES.length;
    if (nextIndex !== this.index) {
      this.index = nextIndex;
      state.phaseIndex = this.index;
      this.transitionAt = state.time;
      state.protectedUntil = Math.max(state.protectedUntil, state.time + BALANCE.transitionGrace);
      this.scene.obstacles.clearNear(this.scene.player, 145);
      this.scene.obstacles.nextSpawn = state.time + 1.5;
      this.scene.player.sprite.setVelocity(0, 0);
      this.scene.app.audio?.effect('phase');
      this.bannerUntil = state.time + 2;
      this.applyVisuals();
    }
    this.multiplier += (this.current.speed - this.multiplier) * Math.min(1, dt * 2);
    const remaining = BALANCE.phaseDuration - state.time % BALANCE.phaseDuration;
    this.warning = remaining <= BALANCE.phaseWarning;
    let banner = '';
    if (this.warning) {
      const next = PHASES[(this.index + 1) % PHASES.length];
      banner = `${next.symbol} ${next.label} IN ${Math.ceil(remaining)} · ${next.message}`;
      const cue = `${cycleIndex}-${Math.ceil(remaining)}`;
      if (cue !== this.lastCue) { this.lastCue = cue; this.scene.app.audio?.effect('warning'); }
    } else if (state.time < this.bannerUntil) {
      banner = `${this.current.symbol} ${this.current.message} · CORE PROTECTED`;
    }
    const el = document.querySelector('#phase-banner');
    if (el.textContent !== banner) el.textContent = banner;
    return !this.warning && state.time - this.transitionAt > BALANCE.transitionGrace;
  }
  applyVisuals() {
    document.documentElement.style.setProperty('--phase', this.current.color);
    if (this.scene.phaseBorder) {
      this.scene.phaseBorder.clear().lineStyle(2, this.current.number, 0.38).strokeRect(24, 24, 672, 672);
      // Distinct border marks remain readable without relying on hue.
      const g = this.scene.phaseBorder;
      for (let n = 0; n <= this.index; n++) g.lineBetween(335 + n * 14, 18, 342 + n * 14, 18);
    }
  }
}
