import type { GameSummary, ModId, PlayerInput, Replay } from '@blubbio/game';
import type { SoloMode } from '@blubbio/shared';

// A solo run once it's over. `settingsId`: the `ModeSettings` it was played with, before its
// `mods`; the replay has them on.
export interface GameResult {
  mode: SoloMode;
  replay: Replay<PlayerInput>;
  summary: GameSummary;
  settingsId: number;
  mods: ModId[];
}
