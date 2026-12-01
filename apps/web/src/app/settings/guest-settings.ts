import { DEFAULT_SETTINGS, parseSettings, type PlayerSettings } from '@blubbio/shared';

/** In `localStorage`: unlike the guest session, a guest's settings outlast the tab. */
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
