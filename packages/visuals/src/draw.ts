import type { Color, Point } from '@blubbio/game';
import type { Graphics } from 'pixi.js';
import { BUBBLE_SIZE } from './layout';
import type { Palette } from './palette';

/** What every draw function draws with, cleared each frame */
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
