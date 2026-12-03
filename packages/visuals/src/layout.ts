import { type GameState, ROW_HEIGHT } from '@blubbio/game';

/** Bubbles drawn a little smaller than they are, so neighbors don't merge into one blob */
export const BUBBLE_SIZE = 0.92;
/** Width of the hold and queue columns beside the board, in bubble radii */
export const SIDE = 4;
export const GAP = 1;
/** Room above the board for the garbage about to land */
export const TOP = 2;
/** Pixi renders text at this size, then scales it to bubble radii, so it stays sharp */
export const TEXT_PX = 64;

export interface Layout {
  boardWidth: number;
  boardHeight: number;
  /** Everything drawn, hold to queue and garbage to the bottom */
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
