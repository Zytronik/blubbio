import { type GameState, canHold } from '@blubbio/game';
import { type Draw, dealtBubble } from './draw';
import { GAP, type Layout, SIDE } from './layout';

// Faded while holding isn't allowed, as after a hold until the next shot
export function drawHold(draw: Draw, state: GameState): void {
  const left = -(SIDE + GAP);
  const alpha = canHold(state) ? 1 : 0.3;
  draw.graphics
    .roundRect(left, 0, SIDE, SIDE, 0.5)
    .stroke({ width: 0.1, color: draw.palette.line, alpha });
  if (state.hold !== null) {
    dealtBubble(draw, { x: left + SIDE / 2, y: SIDE / 2 }, state.hold, alpha, 1.2);
  }
}

const METER = { width: 1.4, height: 10 };

// Under the hold box, filling up from the bottom: faint until full
export function drawRainbowMeter(draw: Draw, { settings, rainbow }: GameState): void {
  if (!settings.rainbow) return;
  const { graphics, palette } = draw;
  const left = -(SIDE + GAP) + (SIDE - METER.width) / 2;
  const top = SIDE + GAP;
  const filled = (METER.height * rainbow) / settings.rainbow.full;
  const full = rainbow >= settings.rainbow.full;
  const stripe = METER.height / palette.bubbles.length;
  palette.bubbles.forEach((color, index) => {
    const from = Math.max(top + index * stripe, top + METER.height - filled);
    const to = top + (index + 1) * stripe;
    if (to <= from) return;
    graphics
      .setFillStyle({ color, alpha: full ? 1 : 0.5 })
      .rect(left, from, METER.width, to - from)
      .fill();
  });
  graphics
    .roundRect(left, top, METER.width, METER.height, 0.3)
    .stroke({ width: 0.1, color: palette.line });
}

// The border takes the color of the current bag's burning bubble.
export function drawQueue(draw: Draw, state: GameState, { boardWidth }: Layout): void {
  const left = boardWidth + GAP;
  const { previewSize, rules } = state.settings;
  const { graphics, palette } = draw;
  const { bagBurning } = state;
  graphics
    .roundRect(left, 0, SIDE, previewSize * 2.6 + 0.6, 0.5)
    .stroke(
      bagBurning !== null
        ? { width: 0.25, color: palette.bubbles[bagBurning] ?? palette.burning }
        : { width: 0.1, color: palette.line },
    );
  state.queue.slice(0, previewSize).forEach((queued, index) => {
    dealtBubble(draw, { x: left + SIDE / 2, y: 1.6 + index * 2.6 }, queued, 1, 1.1);
    // A line before the first bubble of each bag; the queue ends with a whole bag.
    if (index > 0 && (state.queue.length - index) % rules.bagSize === 0) {
      const y = 0.3 + index * 2.6;
      graphics
        .moveTo(left + 0.5, y)
        .lineTo(left + SIDE - 0.5, y)
        .stroke({ width: 0.12, color: palette.text, alpha: 0.5 });
    }
  });
}
