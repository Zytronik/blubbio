import type { GameMode } from '@blubbio/shared';
import { css } from 'styled-system/css';

// Each mode's text color; versus is played in rooms.
export const MODE_TEXT_COLORS: Readonly<Record<GameMode, string>> = {
  sprint: css({ color: 'mode.sprint' }),
  highscore: css({ color: 'mode.highscore' }),
  survival: css({ color: 'mode.survival' }),
  versus: css({ color: 'mode.rooms' }),
};
