import type { GameSettings } from './settings';

// A run started further along the levels: the level starting at `at` ms comes first, at 0, and
// the later ones come as much earlier. The engine never sees head starts, like mods.
export function applyHeadStart(settings: GameSettings, at: number): GameSettings {
  if (at === 0) return settings;
  const first = settings.levels.findIndex((level) => level.from === at);
  if (!settings.headStarts.includes(at) || settings.levelBy !== 'time' || first === -1) {
    throw new RangeError(`A head start at ${at} ms isn't offered`);
  }
  return {
    ...settings,
    levels: settings.levels.slice(first).map((level) => ({ ...level, from: level.from - at })),
    headStarts: [],
  };
}
