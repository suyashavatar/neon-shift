import { formatTime } from '../utils/math.js';
import { BALANCE } from '../config/gameConfig.js';

export class HUD {
  constructor() {
    this.elements = Object.fromEntries(['score', 'time', 'phase', 'ability-status', 'effect-status', 'rail-best'].map((id) => [id, document.getElementById(id)]));
    this.cache = {};
  }
  text(id, value) {
    if (this.cache[id] !== value) {
      this.elements[id].textContent = value;
      this.cache[id] = value;
    }
  }
  update(run, phase = { label: 'STABLE', symbol: '◇' }) {
    this.text('score', String(run.score).padStart(5, '0'));
    this.text('time', formatTime(run.time));
    this.text('phase', `${phase.symbol} ${phase.label}`);
    const cooldown = Math.max(0, run.pulseReadyAt - run.time);
    this.text('ability-status', cooldown ? `PULSE ${Math.ceil(cooldown)}s` : 'PULSE READY');
    document.querySelector('#pulse-button').disabled = cooldown > 0;
    const effects = [];
    if (run.shieldUntil > run.time) effects.push(`SHIELD ${Math.ceil(run.shieldUntil - run.time)}s`);
    if (run.magnetUntil > run.time) effects.push(`MAGNET ${Math.ceil(run.magnetUntil - run.time)}s`);
    if (run.protectedUntil > run.time) effects.push('CORE PROTECTED');
    this.text('effect-status', effects.join(' · ') || `ORB +${BALANCE.orbPoints} · KEEP MOVING`);
  }
}
