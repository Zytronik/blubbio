import { type Color, type GameEvent, type GameState, type Point, cellCenter } from '@blubbio/game';
import { type Draw, bubble } from './draw';
import { BUBBLE_SIZE } from './layout';

const EFFECT_MS = 200;

/** A cleared or dropped bubble fading out */
export interface Effect {
  at: Point;
  color: Color;
  /** When it started, on the `now` clock */
  start: number;
  falls: boolean;
}

/** The effects still running at `now`, plus new ones for this frame's clears and drops */
export function updateEffects(
  effects: readonly Effect[],
  state: GameState,
  events: GameEvent[],
  now: number,
): Effect[] {
  const added = events.flatMap((event) =>
    event.type === 'cleared' || event.type === 'dropped'
      ? event.bubbles.map((cell) => ({
          at: cellCenter(state.board, cell),
          color: cell.color,
          start: now,
          falls: event.type === 'dropped',
        }))
      : [],
  );
  return [...effects, ...added].filter((effect) => now - effect.start < EFFECT_MS);
}

export function drawEffects(draw: Draw, effects: readonly Effect[], now: number): void {
  for (const effect of effects) {
    const progress = (now - effect.start) / EFFECT_MS;
    const at = effect.falls
      ? { x: effect.at.x, y: effect.at.y + progress * progress * 6 }
      : effect.at;
    bubble(draw, at, effect.color, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
  }
}
