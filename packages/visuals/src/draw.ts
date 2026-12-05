import { type Bubble, type Color, type Point, RAINBOW } from '@blubbio/game';
import type { Graphics } from 'pixi.js';
import { BUBBLE_SIZE } from './layout';
import type { Palette } from './palette';

// The player's choice for the aim guide: the share of the shot's path its line covers (0–1)
// and whether the landing shows
export interface AimView {
  line: number;
  landing: boolean;
}

export interface Draw {
  graphics: Graphics;
  palette: Palette;
  aim: AimView;
}

// Pixi splits a circle into segments by its radius in world units, about one bubble: too few
// once the board is scaled to the screen, so bubbles had corners. These stay round at any size.
const SEGMENTS_PER_TURN = 64;
const DEG = Math.PI / 180;

// The look of the old bubble overlay image (v2's bubbleOverlay.png), in shares of the radius
// and in screen angles (0 to the right, clockwise): a light rim, a shine at the top right and a
// shade at the bottom left. The shade is the bubble less a circle at (0.52, -1.43), radius 1.9;
// the angles are where the two meet.
const RIM = 0.06;
const SHINE = { radius: 0.72, from: -67 * DEG, to: -28 * DEG, width: 0.1, alpha: 0.88 };
const SHADE = {
  alpha: 0.2,
  outer: { from: 25.5 * DEG, to: 194.4 * DEG },
  cut: { x: 0.52, y: -1.43, radius: 1.9, from: 141.6 * DEG, to: 78.4 * DEG },
};

// Points along a circle from `from` to `to` (radians), flat for `poly`
export function arcPoints(at: Point, radius: number, from: number, to: number): number[] {
  const steps = Math.max(2, Math.ceil((Math.abs(to - from) / (2 * Math.PI)) * SEGMENTS_PER_TURN));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + ((to - from) * step) / steps;
    return [at.x + Math.cos(angle) * radius, at.y + Math.sin(angle) * radius];
  }).flat();
}

function shadePoints(at: Point, radius: number): number[] {
  const { outer, cut } = SHADE;
  const cutAt = { x: at.x + cut.x * radius, y: at.y + cut.y * radius };
  return [
    ...arcPoints(at, radius, outer.from, outer.to),
    ...arcPoints(cutAt, cut.radius * radius, cut.from, cut.to),
  ];
}

export function bubble(
  { graphics, palette }: Draw,
  at: Point,
  color: Color,
  alpha = 1,
  size = BUBBLE_SIZE,
): void {
  if (color === RAINBOW) {
    // A wedge of every bubble color
    const turn = (2 * Math.PI) / palette.bubbles.length;
    palette.bubbles.forEach((wedge, index) => {
      const points = arcPoints(at, size, index * turn, (index + 1) * turn);
      // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
      graphics.poly([at.x, at.y, ...points]).fill({ color: wedge, alpha });
    });
  } else {
    // Graphics.fill, not Array.fill: the rule can't tell them apart.
    // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
    graphics.poly(arcPoints(at, size, 0, 2 * Math.PI)).fill({
      color: palette.bubbles[color] ?? palette.aim,
      alpha,
    });
  }
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
  graphics.poly(shadePoints(at, size)).fill({ color: palette.shade, alpha: alpha * SHADE.alpha });
  graphics.poly(arcPoints(at, size * SHINE.radius, SHINE.from, SHINE.to), false).stroke({
    width: size * SHINE.width,
    color: palette.rim,
    alpha: alpha * SHINE.alpha,
    cap: 'round',
  });
  graphics.poly(arcPoints(at, size * (1 - RIM / 2), 0, 2 * Math.PI)).stroke({
    width: size * RIM,
    color: palette.rim,
    alpha,
  });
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
    .poly(arcPoints(at, size + 0.12, 0, 2 * Math.PI))
    .stroke({ width: 0.24, color: draw.palette.burning, alpha });
}
