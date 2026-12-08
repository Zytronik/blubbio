import type { GameMode } from '@blubbio/shared';

export const GAME_MODE_NAMES: Readonly<Record<GameMode, string>> = {
  sprint: 'Sprint',
  versus: 'Versus',
  highscore: 'Highscore',
  survival: 'Survival',
};
