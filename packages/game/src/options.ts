import { applyHeadStart } from './head-start';
import type { GameSettings } from './settings';
import type { Ms } from './units';

export interface SoloOptions {
  headStart: Ms;
}

export const NO_OPTIONS: SoloOptions = { headStart: 0 };

export function applyOptions(settings: GameSettings, { headStart }: SoloOptions): GameSettings {
  return applyHeadStart(settings, headStart);
}
