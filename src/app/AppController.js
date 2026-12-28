import { createGame } from './createGame.js';
import { InputManager } from '../systems/InputManager.js';
import { TouchControls } from '../ui/TouchControls.js';
import { UIController } from '../ui/UIController.js';
import { GameScene } from '../scenes/GameScene.js';
import { AudioService } from '../services/AudioService.js';
import { LifecycleService } from '../services/LifecycleService.js';
import { StorageService } from '../services/StorageService.js';
import { PlatformService } from '../services/platform/PlatformService.js';
import { DEFAULT_SETTINGS } from '../state/SettingsState.js';

export class AppController {
  constructor() {
    this.state = 'loading';
    this.storage = new StorageService();
    const defaults = { ...DEFAULT_SETTINGS, reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches };
    const saved = this.storage.load(defaults);
    this.settings = saved.settings;
    this.best = saved.best;
    this.platform = new PlatformService();
    this.audio = new AudioService(this.settings);
    this.input = new InputManager(this);
    this.ui = new UIController(this);
    this.touch = new TouchControls(this);
    this.lifecycle = new LifecycleService(this);
    this.ui.syncSettings();
    this.ui.hud.text('rail-best', String(this.best).padStart(5, '0'));
    this.ui.loading();
    this.game = createGame(this, [GameScene]);
  }
  ready() { this.state = 'menu'; this.ui.menu(); this.platform.loadingFinished(); }
  get scene() { return this.game.scene.getScene('Game'); }
  action(action) {
    if (this.state === 'loading') return;
    this.audio.unlock();
    this.audio.effect('click');
    if (action === 'play' || action === 'restart') this.start();
    if (action === 'pause') this.pause();
    if (action === 'resume') this.resume();
    if (action === 'home') this.home();
    if (action === 'help' || action === 'settings') this.openModal(action);
    if (action === 'back') this.closeModal();
    if (action === 'sound') this.updateSetting('sound', !this.settings.sound);
  }
  start() {
    this.clearCountdown();
    this.platform.stopGameplay();
    this.input.clear();
    this.game.scene.stop('Menu');
    this.game.scene.stop('Game');
    this.state = 'playing';
    this.ui.hide();
    this.game.scene.start('Game');
    this.platform.startGameplay();
  }
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.clear();
    this.game.scene.pause('Game');
    this.platform.stopGameplay();
    this.audio.pause();
    this.ui.paused();
  }
  resume() {
    if (this.state !== 'paused') return;
    this.input.clear();
    this.audio.unlock();
    this.state = 'countdown';
    let remaining = 3;
    this.ui.countdown(remaining);
    const tick = () => {
      if (this.state !== 'countdown') return;
      if (document.hidden) { this.cancelCountdown(); return; }
      if (--remaining > 0) { this.ui.countdown(remaining); this.countdownTimer = window.setTimeout(tick, 600); }
      else {
        this.countdownTimer = null;
        this.input.clear();
        this.state = 'playing';
        this.game.scene.resume('Game');
        this.platform.startGameplay();
        this.ui.hide();
      }
    };
    this.countdownTimer = window.setTimeout(tick, 600);
  }
  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
    else if (this.state === 'countdown') this.cancelCountdown();
    else if (this.state === 'help' || this.state === 'settings') this.closeModal();
  }
  home() {
    if (this.state === 'loading') return;
    this.clearCountdown();
    this.platform.stopGameplay();
    this.input.clear();
    this.game.scene.stop('Game');
    this.game.scene.start('Menu');
    this.state = 'menu';
    document.querySelector('#phase-banner').textContent = '';
    document.documentElement.style.setProperty('--phase', '#64b6ff');
    this.ui.menu();
    this.ui.hud.text('score', '00000');
    this.ui.hud.text('time', '00:00');
    this.ui.hud.text('phase', '◇ STABLE');
    this.ui.hud.text('ability-status', 'PULSE READY');
    this.ui.hud.text('effect-status', 'COLLECT ENERGY. AVOID THE EDGES OF DANGER.');
    document.querySelector('#pause-button').disabled = true;
  }
  pulse() { if (this.state === 'playing') this.scene.pulse?.(); }
  finish(result) {
    if (this.state !== 'playing') return;
    this.state = 'gameover';
    this.platform.stopGameplay();
    this.input.clear();
    const isBest = result.score > this.best;
    this.best = Math.max(this.best, result.score);
    this.storage.save(this.best, this.settings);
    this.ui.hud.text('rail-best', String(this.best).padStart(5, '0'));
    this.lastResult = { ...result, best: this.best, isBest };
    this.ui.results(this.lastResult);
  }
  clearCountdown() { window.clearTimeout(this.countdownTimer); this.countdownTimer = null; }
  cancelCountdown() {
    if (this.state !== 'countdown') return;
    this.clearCountdown();
    this.state = 'paused';
    this.audio.pause();
    this.ui.paused();
  }
  openModal(kind) {
    if (this.state === 'countdown') this.cancelCountdown();
    if (this.state === 'playing') this.pause();
    if (this.state !== 'help' && this.state !== 'settings') this.returnTo = this.state;
    this.input.clear();
    this.state = kind;
    this.ui[kind]();
  }
  closeModal() {
    if (this.state !== 'help' && this.state !== 'settings') return;
    this.state = this.returnTo || 'menu';
    if (this.state === 'paused') { this.audio.pause(); this.ui.paused(); }
    else if (this.state === 'gameover') this.ui.results(this.lastResult);
    else { this.state = 'menu'; this.ui.menu(); }
  }
  updateSetting(key, value) {
    if (!(key in this.settings)) return;
    if (key === 'quality' && !['high', 'low'].includes(value)) return;
    if (key !== 'quality' && typeof value !== 'boolean') return;
    this.settings[key] = value;
    this.storage.save(this.best, this.settings);
    this.audio.configure(this.settings);
    this.ui.syncSettings();
  }
  destroy() {
    this.clearCountdown();
    this.platform.stopGameplay();
    this.touch.destroy();
    this.input.destroy();
    this.lifecycle.destroy();
    this.audio.destroy();
    this.ui.destroy();
    this.game.destroy(true);
  }
}
