import {
  type Bubble,
  type Color,
  type GameEvent,
  type GameState,
  type Point,
  cellCenter,
} from '@blubbio/game';
import { type Draw, arcPoints, dealtBubble } from './draw';
import { BUBBLE_SIZE } from './layout';
import { pathLength, pointAlong } from './path';

const POP_MS = 200;
const STREAK_MS = 140;
const STREAK_PIECE = 0.25;

export type Effect =
  | { kind: 'pop'; at: Point; bubble: Bubble; start: number; falls: boolean }
  | { kind: 'streak'; path: Point[]; color: Color; start: number };

const LIFETIME_MS: Record<Effect['kind'], number> = { pop: POP_MS, streak: STREAK_MS };

function effectsOf(event: GameEvent, state: GameState, now: number): Effect[] {
  switch (event.type) {
    case 'shot':
      return [
        {
          kind: 'streak',
          path: [...event.path, cellCenter(state.board, event.target)],
          color: event.color,
          start: now,
        },
      ];
    case 'cleared':
    case 'dropped':
      return event.bubbles.map((cell) => ({
        kind: 'pop',
        at: cellCenter(state.board, cell),
        bubble: { color: cell.color, burning: event.type === 'cleared' && event.burned },
        start: now,
        falls: event.type === 'dropped',
      }));
    default:
      return [];
  }
}

export function updateEffects(
  effects: readonly Effect[],
  state: GameState,
  events: GameEvent[],
  now: number,
): Effect[] {
  const added = events.flatMap((event) => effectsOf(event, state, now));
  return [...effects, ...added].filter((effect) => now - effect.start < LIFETIME_MS[effect.kind]);
}

function drawStreak(draw: Draw, path: Point[], color: Color, progress: number): void {
  const { graphics, palette } = draw;
  const tint = palette.bubbles[color] ?? palette.rim;
  const fade = (1 - progress) * (1 - progress);
  const width = BUBBLE_SIZE * 1.2 * (1 - 0.6 * progress);
  const total = pathLength(path);
  for (let at = 0; at < total; at += STREAK_PIECE) {
    const from = pointAlong(path, at);
    const to = pointAlong(path, Math.min(total, at + STREAK_PIECE));
    const near = (at + STREAK_PIECE) / total;
    graphics
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y)
      .stroke({ width, color: tint, alpha: 0.7 * near * fade, cap: 'round' })
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y)
      .stroke({ width: width * 0.3, color: palette.rim, alpha: 0.8 * near * fade, cap: 'round' });
  }
  const end = path.at(-1);
  if (end !== undefined) {
    graphics
      .setFillStyle({ color: palette.rim, alpha: 0.5 * fade })
      .poly(arcPoints(end, BUBBLE_SIZE * (1 + 0.6 * progress), 0, 2 * Math.PI))
      .fill();
  }
}

export function drawEffects(draw: Draw, effects: readonly Effect[], now: number): void {
  for (const effect of effects) {
    const progress = (now - effect.start) / LIFETIME_MS[effect.kind];
    if (effect.kind === 'streak') {
      drawStreak(draw, effect.path, effect.color, progress);
      continue;
    }
    const at = effect.falls
      ? { x: effect.at.x, y: effect.at.y + progress * progress * 6 }
      : effect.at;
    dealtBubble(draw, at, effect.bubble, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
  }
}
