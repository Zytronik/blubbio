import {
  type GameSettings,
  type Level,
  MOD_CONFLICTS,
  MOD_IDS,
  type ModId,
  type ModTable,
} from './settings';

function withLevels(settings: GameSettings, change: Partial<Level>): GameSettings {
  return { ...settings, levels: settings.levels.map((level) => ({ ...level, ...change })) };
}

function withEffect(settings: GameSettings, offered: ModTable, id: ModId): GameSettings {
  const { messy, easy, rush, pressure, shortQueue } = offered;
  switch (id) {
    case 'noLanding':
      return withLevels(settings, { landing: 0 });
    case 'noAimLine':
      return withLevels(settings, { aimLine: 0 });
    case 'messy':
      return messy ? withLevels(settings, { messiness: messy.messiness }) : settings;
    case 'easy':
      return easy ? withLevels(settings, { messiness: easy.messiness }) : settings;
    case 'rush':
      return rush ? withLevels(settings, { garbageDelay: rush.garbageDelay }) : settings;
    case 'pressure':
      return pressure
        ? withLevels(settings, { pushEvery: pressure.pushEvery, pushRows: pressure.pushRows })
        : settings;
    case 'noHold':
      return { ...settings, hold: 'off' };
    case 'shortQueue':
      return shortQueue
        ? { ...settings, previewSize: Math.min(settings.previewSize, shortQueue.previewSize) }
        : settings;
  }
}

// The settings a game is played with once the player's mods are on: the engine never sees mods,
// so replays and watchers play these like any other settings. Each mod scales every level's
// points; in `MOD_IDS` order, so the same mods always give the same multiplier.
export function applyMods(settings: GameSettings, mods: readonly ModId[]): GameSettings {
  const conflict = MOD_CONFLICTS.find(([a, b]) => mods.includes(a) && mods.includes(b));
  if (conflict) throw new RangeError(`The mods ${conflict[0]} and ${conflict[1]} conflict`);
  let applied = settings;
  for (const id of MOD_IDS.filter((mod) => mods.includes(mod))) {
    const multiplier = settings.mods[id]?.multiplier;
    if (multiplier === undefined) throw new RangeError(`The mod ${id} isn't offered`);
    applied = withEffect(applied, settings.mods, id);
    applied = {
      ...applied,
      levels: applied.levels.map((level) => ({
        ...level,
        scoreMultiplier: Math.floor((level.scoreMultiplier * multiplier) / 100),
      })),
    };
  }
  return applied;
}
