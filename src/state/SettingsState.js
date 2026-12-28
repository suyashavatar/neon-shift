export const DEFAULT_SETTINGS = Object.freeze({
  sound: true,
  music: true,
  reducedMotion: false,
  quality: 'high',
  leftHanded: false,
});

export function validateSettings(value, defaults = DEFAULT_SETTINGS) {
  const settings = { ...defaults };
  if (!value || typeof value !== 'object') return settings;
  for (const key of ['sound', 'music', 'reducedMotion', 'leftHanded']) {
    if (typeof value[key] === 'boolean') settings[key] = value[key];
  }
  if (value.quality === 'high' || value.quality === 'low') settings.quality = value.quality;
  return settings;
}
