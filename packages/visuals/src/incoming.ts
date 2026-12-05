import { type GameState, cellCenter, currentLevel } from '@blubbio/game';
import type { Text } from 'pixi.js';
import type { Draw } from './draw';
import { BUBBLE_SIZE, type Layout, TOP } from './layout';

export function drawIncoming(
  { graphics, palette }: Draw,
  count: Text,
  state: GameState,
  { boardWidth }: Layout,
  t: number,
): void {
  const { board, incoming } = state;
  const next = incoming[0];
  count.visible = next !== undefined;
  if (next === undefined) return;

  const progress = 1 - (next.landsAt - t) / Math.max(1, currentLevel(state).garbageDelay);
  const pushed = { topRowSmall: !board.topRowSmall, rows: [] };
  next.cells.forEach((color, col) => {
    const { x } = cellCenter(pushed, { row: 0, col });
    graphics
      .moveTo(x + BUBBLE_SIZE, -BUBBLE_SIZE)
      .arc(x, -BUBBLE_SIZE, BUBBLE_SIZE, 0, Math.PI)
      .stroke({
        width: 0.25,
        color: palette.bubbles[color] ?? palette.aim,
        alpha: Math.min(1, Math.max(0.3, progress)),
      });
  });
  count.text = String(incoming.length);
  count.position.set(boardWidth / 2, -TOP / 2 - 0.2);
}
