import type { GameState } from '@blubbio/game';
import { type Draw, bubble } from './draw';
import { GAP, type Layout, SIDE } from './layout';

/** The held bubble, left of the board */
export function drawHold(draw: Draw, state: GameState): void {
  const left = -(SIDE + GAP);
  draw.graphics
    .roundRect(left, 0, SIDE, SIDE, 0.5)
    .stroke({ width: 0.1, color: draw.palette.line });
  if (state.hold !== null) bubble(draw, { x: left + SIDE / 2, y: SIDE / 2 }, state.hold, 1, 1.2);
}

/** The next bubbles, right of the board */
export function drawQueue(draw: Draw, state: GameState, { boardWidth }: Layout): void {
  const left = boardWidth + GAP;
  const { previewSize } = state.settings;
  draw.graphics
    .roundRect(left, 0, SIDE, previewSize * 2.6 + 0.6, 0.5)
    .stroke({ width: 0.1, color: draw.palette.line });
  state.queue.slice(0, previewSize).forEach((color, index) => {
    bubble(draw, { x: left + SIDE / 2, y: 1.6 + index * 2.6 }, color, 1, 1.1);
  });
}
