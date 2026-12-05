import type { Color, Point } from '@blubbio/game';
import type { Graphics } from 'pixi.js';
import { BUBBLE_SIZE } from './layout';
import type { Palette } from './palette';

export interface Draw {
  graphics: Graphics;
  palette: Palette;
}

// The color's share of a bubble's radius; the rest is the outline, as in v1
const FILL_SHARE = 0.88;
// Pixi splits a circle into segments by its radius in world units, about one bubble: too few
// once the board is scaled to the screen, so bubbles had corners. These stay round at any size.
const SEGMENTS_PER_TURN = 64;

// Points along a circle from `from` to `to` (radians, clockwise on screen), flat for `poly`
export function arcPoints(at: Point, radius: number, from: number, to: number): number[] {
  const steps = Math.max(2, Math.ceil((Math.abs(to - from) / (2 * Math.PI)) * SEGMENTS_PER_TURN));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + ((to - from) * step) / steps;
    return [at.x + Math.cos(angle) * radius, at.y + Math.sin(angle) * radius];
  }).flat();
}

function circle(graphics: Graphics, at: Point, radius: number): Graphics {
  return graphics.poly(arcPoints(at, radius, 0, 2 * Math.PI));
}

export function bubble(
  { graphics, palette }: Draw,
  at: Point,
  color: Color,
  alpha = 1,
  size = BUBBLE_SIZE,
): void {
  // Graphics.fill, not Array.fill: the rule can't tell them apart.
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
  circle(graphics, at, size).fill({ color: palette.outline, alpha });
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
  circle(graphics, at, size * FILL_SHARE).fill({
    color: palette.bubbles[color] ?? palette.aim,
    alpha,
  });
}
