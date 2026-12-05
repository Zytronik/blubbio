import type { Bubble, Color, Point } from '@blubbio/game';
import type { Graphics } from 'pixi.js';
import { BUBBLE_SIZE } from './layout';
import type { Palette } from './palette';

export interface Draw {
  graphics: Graphics;
  palette: Palette;
}

export function bubble(
  { graphics, palette }: Draw,
  at: Point,
  color: Color,
  alpha = 1,
  size = BUBBLE_SIZE,
): void {
  const fill = { color: palette.bubbles[color] ?? palette.aim, alpha };
  // Graphics.fill, not Array.fill: the rule can't tell them apart.
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
  graphics.circle(at.x, at.y, size).fill(fill);
}

// A bubble from the queue, with a ring when it burns
export function dealtBubble(
  draw: Draw,
  at: Point,
  { color, burning }: Bubble,
  alpha = 1,
  size = BUBBLE_SIZE,
): void {
  bubble(draw, at, color, alpha, size);
  if (!burning) return;
  draw.graphics
    .circle(at.x, at.y, size + 0.12)
    .stroke({ width: 0.24, color: draw.palette.burning, alpha });
}
