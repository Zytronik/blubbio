import { type Bubble, type GameEvent, type GameState, type Point, cellCenter } from '@blubbio/game';
import { type Draw, dealtBubble } from './draw';
import { BUBBLE_SIZE } from './layout';

const EFFECT_MS = 200;

export interface Effect {
  at: Point;
  // Burning: popped by a burning bubble off a wall
  bubble: Bubble;
  start: number;
  falls: boolean;
}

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
          bubble: { color: cell.color, burning: event.type === 'cleared' && event.burned },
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
    dealtBubble(draw, at, effect.bubble, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
  }
}
