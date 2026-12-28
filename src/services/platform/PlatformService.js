import { StandaloneAdapter } from './StandaloneAdapter.js';

export class PlatformService {
  constructor(adapter = new StandaloneAdapter()) {
    this.adapter = adapter;
    this.playing = false;
    this.initialized = this.call('initialize');
  }
  async call(method) {
    try {
      if (method !== 'initialize') await this.initialized;
      await this.adapter[method]?.();
      return true;
    }
    catch { return false; } // A missing or failed future SDK cannot block play.
  }
  loadingFinished() { return this.call('loadingFinished'); }
  startGameplay() {
    if (this.playing) return;
    this.playing = true;
    return this.call('gameplayStart');
  }
  stopGameplay() {
    if (!this.playing) return;
    this.playing = false;
    return this.call('gameplayStop');
  }
}
