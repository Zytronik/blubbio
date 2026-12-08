import {
  type Bubble,
  type CellRef,
  type GameEvent,
  type GameState,
  type Point,
  cellCenter,
} from '@blubbio/game';
import { type Draw, arcPoints, bubble as drawBubble, dealtBubble } from './draw';
import { BUBBLE_SIZE } from './layout';
import { pathLength, pointAlong } from './path';

const POP_MS = 200;
const FLIGHT_SPEED = 0.16;
const MAX_FLIGHT_MS = 200;
const TRAIL_LENGTH = 7;
const TRAIL_PIECE = 0.2;
const LANDING_MS = 120;

export type Effect =
  | { kind: 'pop'; cell: CellRef; at: Point; bubble: Bubble; start: number; falls: boolean }
  | {
      kind: 'flight';
      path: Point[];
      length: number;
      bubble: Bubble;
      target: CellRef;
      start: number;
      lands: number;
    };

type Flight = Extract<Effect, { kind: 'flight' }>;
type Shot = Extract<GameEvent, { type: 'shot' }>;

function flightPath(event: Shot, state: GameState): Point[] {
  return [...event.path, cellCenter(state.board, event.target)];
}

function flightMs(length: number): number {
  return Math.min(MAX_FLIGHT_MS, length / FLIGHT_SPEED);
}

export function shotFlightMs(event: Shot, state: GameState): number {
  return flightMs(pathLength(flightPath(event, state)));
}

function endOf(effect: Effect): number {
  return effect.kind === 'pop' ? effect.start + POP_MS : effect.lands + LANDING_MS;
}

function flightOf(event: Shot, state: GameState, now: number): Flight {
  const path = flightPath(event, state);
  const length = pathLength(path);
  return {
    kind: 'flight',
    path,
    length,
    bubble: { color: event.color, burning: event.burning },
    target: event.target,
    start: now,
    lands: now + flightMs(length),
  };
}

export function updateEffects(
  effects: readonly Effect[],
  state: GameState,
  events: GameEvent[],
  now: number,
): Effect[] {
  const added: Effect[] = [];
  let popsStart = now;
  for (const event of events) {
    if (event.type === 'shot') {
      const flight = flightOf(event, state, now);
      added.push(flight);
      popsStart = Math.max(popsStart, flight.lands);
    }
  }
  for (const event of events) {
    if (event.type !== 'cleared' && event.type !== 'dropped') continue;
    for (const cell of event.bubbles) {
      added.push({
        kind: 'pop',
        cell,
        at: cellCenter(state.board, cell),
        bubble: { color: cell.color, burning: event.type === 'cleared' && event.burned },
        start: popsStart,
        falls: event.type === 'dropped',
      });
    }
  }
  return [...effects, ...added].filter((effect) => now < endOf(effect));
}

export function flyingTo(effects: readonly Effect[], now: number): CellRef[] {
  return effects.flatMap((effect) =>
    effect.kind === 'flight' && now < effect.lands ? [effect.target] : [],
  );
}

const sameCell = (a: CellRef, b: CellRef): boolean => a.row === b.row && a.col === b.col;

function drawTrail(draw: Draw, effect: Flight, now: number): void {
  const { graphics, palette } = draw;
  const flown = Math.min(1, (now - effect.start) / (effect.lands - effect.start));
  const settled = Math.max(0, (now - effect.lands) / LANDING_MS);
  const head = effect.length * flown;
  const tail = Math.max(0, head - TRAIL_LENGTH * (1 - settled));
  const tint = palette.bubbles[effect.bubble.color] ?? palette.rim;
  for (let at = tail; at < head; at += TRAIL_PIECE) {
    const from = pointAlong(effect.path, at);
    const to = pointAlong(effect.path, Math.min(head, at + TRAIL_PIECE));
    const near = (at - tail) / TRAIL_LENGTH;
    const width = 2 * BUBBLE_SIZE * near;
    graphics
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y)
      .stroke({ width, color: tint, alpha: 0.55 * near * near, cap: 'round' })
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y)
      .stroke({ width: 0.35 * width, color: palette.rim, alpha: 0.7 * near, cap: 'round' });
  }
  if (flown < 1) {
    dealtBubble(draw, pointAlong(effect.path, head), effect.bubble);
    return;
  }
  const end = effect.path.at(-1);
  if (end === undefined) return;
  graphics
    .setFillStyle({ color: palette.rim, alpha: 0.45 * (1 - settled) })
    .poly(arcPoints(end, BUBBLE_SIZE * (1 + 0.5 * settled), 0, 2 * Math.PI))
    .fill();
}

export function drawEffects(draw: Draw, effects: readonly Effect[], now: number): void {
  const landing = flyingTo(effects, now);
  for (const effect of effects) {
    if (effect.kind === 'flight') {
      drawTrail(draw, effect, now);
      continue;
    }
    const progress = (now - effect.start) / POP_MS;
    if (progress < 0) {
      if (!landing.some((cell) => sameCell(cell, effect.cell))) {
        drawBubble(draw, effect.at, effect.bubble.color);
      }
      continue;
    }
    const at = effect.falls
      ? { x: effect.at.x, y: effect.at.y + progress * progress * 6 }
      : effect.at;
    dealtBubble(draw, at, effect.bubble, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
  }
}
