import type { Color, Point } from '@blubbio/game';
import type { Graphics } from 'pixi.js';
import { BUBBLE_SIZE } from './layout';

// The color's share of a bubble's radius; the rest is the outline, as in v1
const FILL_SHARE = 0.8;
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
  graphics.circle(at.x, at.y, size).fill({ color: palette.outline, alpha });
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
  graphics.circle(at.x, at.y, size * FILL_SHARE).fill(fill);
}
