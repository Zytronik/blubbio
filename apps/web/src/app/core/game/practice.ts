import type { GameSettings } from '@blubbio/game';

export function practiceSettings(settings: GameSettings): GameSettings {
  return { ...settings, timeLimit: null, clearTarget: null, levels: settings.levels.slice(0, 1) };
}
