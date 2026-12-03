import { DEFAULT_SETTINGS, parseSettings, type PlayerSettings } from '@blubbio/shared';

const KEY = 'blubbio.settings';

export function loadGuestSettings(): PlayerSettings {
  try {
    const stored = localStorage.getItem(KEY);
    return stored === null ? DEFAULT_SETTINGS : parseSettings(JSON.parse(stored));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveGuestSettings(settings: PlayerSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage off: the settings last until the page is left.
  }
}
