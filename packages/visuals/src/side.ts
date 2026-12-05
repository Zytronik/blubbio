import type { GameState } from '@blubbio/game';
import { type Draw, dealtBubble } from './draw';
import { GAP, type Layout, SIDE } from './layout';

export function drawHold(draw: Draw, state: GameState): void {
  const left = -(SIDE + GAP);
  draw.graphics
    .roundRect(left, 0, SIDE, SIDE, 0.5)
    .stroke({ width: 0.1, color: draw.palette.line });
  if (state.hold !== null) {
    dealtBubble(draw, { x: left + SIDE / 2, y: SIDE / 2 }, state.hold, 1, 1.2);
  }
}

// The border takes the color of the next burning bubble still to come.
export function drawQueue(draw: Draw, state: GameState, { boardWidth }: Layout): void {
  const left = boardWidth + GAP;
  const { previewSize } = state.settings;
  const { palette } = draw;
  const coming = state.queue.slice(previewSize).find(({ burning }) => burning);
  draw.graphics
    .roundRect(left, 0, SIDE, previewSize * 2.6 + 0.6, 0.5)
    .stroke(
      coming
        ? { width: 0.25, color: palette.bubbles[coming.color] ?? palette.burning }
        : { width: 0.1, color: palette.line },
    );
  state.queue.slice(0, previewSize).forEach((queued, index) => {
    dealtBubble(draw, { x: left + SIDE / 2, y: 1.6 + index * 2.6 }, queued, 1, 1.1);
  });
}
