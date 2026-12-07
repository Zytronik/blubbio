import type { GameSummary, PlayerInput, Replay, SoloOptions } from '@blubbio/game';
import type { SoloMode } from '@blubbio/shared';

export interface GameResult {
  mode: SoloMode;
  replay: Replay<PlayerInput>;
  summary: GameSummary;
  settingsId: number;
  options: SoloOptions;
}
