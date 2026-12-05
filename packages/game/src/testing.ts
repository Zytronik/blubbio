import { type Color, emptyBoard } from './board';
import type { GameState } from './game';

// Colors by row, then column
export type Bubbles = Record<number, Record<number, Color>>;

export function withBubbles(
  state: GameState,
  bubbles: Bubbles,
  current: Color,
  burning = false,
): GameState {
  const board = emptyBoard(state.settings.rules);
  for (const [row, cols] of Object.entries(bubbles)) {
    for (const [col, color] of Object.entries(cols)) {
      const cells = board.rows[Number(row)];
      if (cells) cells[Number(col)] = color;
    }
  }
  return { ...state, board, current: { color: current, burning } };
}
