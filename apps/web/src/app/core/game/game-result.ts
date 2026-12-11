import type { GameSummary, RecordedInput, Replay, SoloOptions } from '@blubbio/game';
import type { SoloMode } from '@blubbio/shared';

export interface GameResult {
  mode: SoloMode;
  replay: Replay<RecordedInput>;
  summary: GameSummary;
  settingsId: number;
  seasonId: number;
  options: SoloOptions;
}
