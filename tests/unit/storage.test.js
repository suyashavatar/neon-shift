import { describe, expect, it } from 'vitest';
import { StorageService, STORAGE_KEY } from '../../src/services/StorageService.js';
import { DEFAULT_SETTINGS } from '../../src/state/SettingsState.js';
import { PlatformService } from '../../src/services/platform/PlatformService.js';

function memoryStorage(initial) {
  const map = new Map(initial ? [[STORAGE_KEY, initial]] : []);
  return { getItem: (key) => map.get(key) || null, setItem: (key, value) => map.set(key, value) };
}

describe('storage and platform isolation', () => {
  it('loads safe defaults with no saved data', () => {
    expect(new StorageService(memoryStorage()).load()).toEqual({ best: 0, settings: DEFAULT_SETTINGS });
  });
  it('round-trips best score and settings', () => {
    const storage = memoryStorage();
    const service = new StorageService(storage);
    service.save(1250, { ...DEFAULT_SETTINGS, sound: false, quality: 'low' });
    expect(new StorageService(storage).load()).toMatchObject({ best: 1250, settings: { sound: false, quality: 'low' } });
  });
  it.each(['not json', 'null', '{"version":9,"best":300}', '{"version":1,"best":-40,"settings":{"sound":"yes","quality":"ultra"}}'])('rejects corrupt or unsupported data: %s', (raw) => {
    expect(new StorageService(memoryStorage(raw)).load()).toEqual({ best: 0, settings: DEFAULT_SETTINGS });
  });
  it('rejects unsafe numeric scores', () => {
    const service = new StorageService(memoryStorage());
    service.save(Infinity, DEFAULT_SETTINGS);
    expect(service.memory.best).toBe(0);
  });
  it('continues in memory when storage is blocked', () => {
    const service = new StorageService({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
    expect(service.load().best).toBe(0);
    expect(service.save(50, DEFAULT_SETTINGS)).toBe(false);
    expect(service.memory.best).toBe(50);
  });
  it('isolates failed SDK lifecycle calls and suppresses duplicates', async () => {
    let starts = 0, stops = 0;
    const platform = new PlatformService({
      initialize() { throw new Error('SDK missing'); },
      gameplayStart() { starts++; throw new Error('SDK unavailable'); },
      gameplayStop() { stops++; },
    });
    expect(await platform.initialized).toBe(false);
    await platform.startGameplay(); await platform.startGameplay();
    await platform.stopGameplay(); await platform.stopGameplay();
    expect(starts).toBe(1); expect(stops).toBe(1);
  });
});
