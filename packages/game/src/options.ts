import { applyHeadStart } from './head-start';
import { applyMods } from './mods';
import type { GameSettings, ModId } from './settings';
import type { Ms } from './units';

export interface SoloOptions {
  mods: ModId[];
  headStart: Ms;
}

export const NO_OPTIONS: SoloOptions = { mods: [], headStart: 0 };

export function applyOptions(
  settings: GameSettings,
  { mods, headStart }: SoloOptions,
): GameSettings {
  return applyHeadStart(applyMods(settings, mods), headStart);
}
