import { type GameState, ROW_HEIGHT } from '@blubbio/game';

// A cell's radius: neighbours touch, as in v1.
export const BUBBLE_SIZE = 1;
export const SIDE = 4;
export const GAP = 1;
export const TOP = 2;
export const TEXT_PX = 64;

export interface Layout {
  boardWidth: number;
  boardHeight: number;
  width: number;
  height: number;
}

export function layoutOf(state: GameState): Layout {
  const boardWidth = 2 * state.settings.rules.columns;
  const boardHeight = state.board.rows.length * ROW_HEIGHT + 2;
  return {
    boardWidth,
    boardHeight,
    width: SIDE + GAP + boardWidth + GAP + SIDE,
    height: TOP + boardHeight,
  };
}
