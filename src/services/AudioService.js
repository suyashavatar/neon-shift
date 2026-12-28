// All sounds are original oscillator synthesis; no external recordings or requests.
export class AudioService {
  constructor(settings) {
    this.settings = settings;
    this.context = null;
    this.master = null;
    this.musicBus = null;
    this.nextBeat = 0;
    this.beat = 0;
    this.voices = new Set();
  }
  unlock() {
    try {
      if (!this.context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.connect(this.context.destination);
        this.musicBus = this.context.createGain();
        this.musicBus.connect(this.master);
        this.configure(this.settings);
      }
      this.context.resume().catch(() => {});
    } catch { /* Silent play remains available without audio. */ }
  }
  configure(settings) {
    this.settings = settings;
    if (this.master) this.master.gain.setTargetAtTime(settings.sound ? 0.3 : 0, this.context.currentTime, 0.025);
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(settings.music ? 0.4 : 0, this.context.currentTime, 0.05);
  }
  tone(frequency, endFrequency, duration, type = 'sine', volume = 0.2, delay = 0, music = false) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || !this.settings.sound || this.voices.size >= 48) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(music ? this.musicBus : this.master);
    this.voices.add(oscillator);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); this.voices.delete(oscillator); };
  }
  effect(name) {
    const definitions = {
      orb: [760, 1350, 0.09, 'sine', 0.2],
      pulse: [230, 40, 0.4, 'triangle', 0.5],
      shield: [450, 95, 0.22, 'triangle', 0.3],
      warning: [440, 570, 0.14, 'sine', 0.24],
      phase: [260, 700, 0.3, 'triangle', 0.25],
      powerup: [440, 880, 0.3, 'sine', 0.3],
      death: [160, 30, 0.5, 'sawtooth', 0.18],
      click: [570, 430, 0.05, 'sine', 0.12],
    };
    if (definitions[name]) this.tone(...definitions[name]);
  }
  pause() { this.context?.suspend().catch(() => {}); }
  tick() {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || !this.settings.music || !this.settings.sound) return;
    if (this.nextBeat < ctx.currentTime) this.nextBeat = ctx.currentTime + 0.04;
    if (this.nextBeat > ctx.currentTime + 0.15) return;
    const delay = this.nextBeat - ctx.currentTime;
    // Original restrained ambient composition, synthesized entirely in-browser.
    const roots = [146.83, 130.81, 174.61, 155.56];
    const steps = [0, 10, 7, 14, 3, 12, 5, 17];
    const root = roots[Math.floor(this.beat / 16) % roots.length];
    const note = root * 2 ** (steps[this.beat % steps.length] / 12);
    this.tone(note * 2, note * 2, 0.8, 'sine', 0.075, delay, true);
    if (this.beat % 4 === 0) {
      this.tone(root / 2, root / 2, 1.4, 'triangle', 0.12, delay, true);
      this.tone(85, 38, 0.2, 'sine', 0.22, delay, true);
    }
    if (this.beat % 8 === 0) this.tone(root * 3, root * 3, 1.8, 'sine', 0.03, delay, true);
    this.beat++;
    this.nextBeat += 0.375;
  }
  destroy() {
    for (const voice of this.voices) { try { voice.stop(); } catch { /* Already stopped. */ } }
    this.context?.close().catch(() => {});
    this.voices.clear();
  }
}
