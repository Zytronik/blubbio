import { type GameState, ROW_HEIGHT, cellCenter } from '@blubbio/game';
import { type Draw, bubble } from './draw';
import type { Layout } from './layout';

/** The board's background, its death line and its bubbles */
export function drawBoard(draw: Draw, state: GameState, { boardWidth, boardHeight }: Layout): void {
  const { board } = state;
  const { graphics, palette } = draw;
  graphics.rect(0, 0, boardWidth, boardHeight).fill(palette.board);

  const deathLine = 1 + (state.settings.rules.rows - 0.5) * ROW_HEIGHT;
  graphics.moveTo(0, deathLine).lineTo(boardWidth, deathLine).stroke({
    width: 0.1,
    color: palette.danger,
    alpha: 0.6,
  });

  board.rows.forEach((cells, row) => {
    cells.forEach((color, col) => {
      if (color !== null) bubble(draw, cellCenter(board, { row, col }), color);
    });
  });
}
