import { type CellRef, type GameState, ROW_HEIGHT, cellCenter } from '@blubbio/game';
import { type Draw, bubble } from './draw';
import type { Layout } from './layout';

export function drawBoard(
  draw: Draw,
  state: GameState,
  { boardWidth, boardHeight }: Layout,
  hidden: readonly CellRef[],
): void {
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
      if (color === null || hidden.some((cell) => cell.row === row && cell.col === col)) return;
      bubble(draw, cellCenter(board, { row, col }), color);
    });
  });
}
