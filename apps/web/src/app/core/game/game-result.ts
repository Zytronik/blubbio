import type { GameSummary, PlayerInput, Replay, SoloOptions } from '@blubbio/game';
import type { SoloMode } from '@blubbio/shared';

// A solo run once it's over. `settingsId`: the `ModeSettings` it was played with, before its
// `options`; the replay has them applied.
export interface GameResult {
  mode: SoloMode;
  replay: Replay<PlayerInput>;
  summary: GameSummary;
  settingsId: number;
  options: SoloOptions;
}
