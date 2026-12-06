import { DEFAULT_SETTINGS, parseSettings, type PlayerSettings } from '@blubbio/shared';
import { readJson, writeJson } from '../storage/storage';

const KEY = 'blubbio.settings';

export function loadGuestSettings(): PlayerSettings {
  const stored = readJson(KEY);
  return stored === null ? DEFAULT_SETTINGS : parseSettings(stored);
}

export function saveGuestSettings(settings: PlayerSettings): void {
  writeJson(KEY, settings);
}
