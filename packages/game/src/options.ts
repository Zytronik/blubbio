import { applyHeadStart } from './head-start';
import type { GameSettings } from './settings';

// What a player picks before a solo run, among what its settings offer
export interface SoloOptions {
  // ms into the levels; 0: from the start
  headStart: number;
}

export const NO_OPTIONS: SoloOptions = { headStart: 0 };

// The settings the run plays: the replay keeps these, so watchers and replays need no options.
export function applyOptions(settings: GameSettings, { headStart }: SoloOptions): GameSettings {
  return applyHeadStart(settings, headStart);
}
