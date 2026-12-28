import { DEFAULT_SETTINGS, validateSettings } from '../state/SettingsState.js';

export const STORAGE_KEY = 'neon-shift:v1';
const validBest = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;

export class StorageService {
  constructor(storage) {
    this.available = true;
    try { this.storage = storage === undefined ? globalThis.localStorage : storage; }
    catch { this.storage = null; }
    if (!this.storage) this.available = false;
    this.memory = { version: 1, best: 0, settings: { ...DEFAULT_SETTINGS } };
  }
  load(defaults = DEFAULT_SETTINGS) {
    this.memory.settings = { ...defaults };
    if (this.available) {
      try {
        const raw = this.storage.getItem(STORAGE_KEY);
        const value = raw ? JSON.parse(raw) : null;
        if (value?.version === 1) {
          this.memory = { version: 1, best: validBest(value.best), settings: validateSettings(value.settings, defaults) };
        }
      } catch {
        // Corrupt JSON is ignored; unavailable storage never prevents a run.
        try { this.storage.getItem(STORAGE_KEY); } catch { this.available = false; }
      }
    }
    return { best: this.memory.best, settings: { ...this.memory.settings } };
  }
  save(best, settings) {
    this.memory = { version: 1, best: validBest(best), settings: validateSettings(settings) };
    if (this.available) {
      try { this.storage.setItem(STORAGE_KEY, JSON.stringify(this.memory)); }
      catch { this.available = false; }
    }
    return this.available;
  }
}
