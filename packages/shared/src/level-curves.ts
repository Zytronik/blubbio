import type { Level, Messiness } from '@blubbio/game';
import { LEVEL_LIMITS } from './game-settings';
import { isWholeIn } from './guards';

// An admin tool: it writes a level table, which is what's stored and played. It runs once in the
// admin's browser, so it may use `**`; the engine only ever reads the whole numbers it gives.

export const CURVE_SHAPES = ['linear', 'slowStart', 'fastStart', 'geometric'] as const;
export type CurveShape = (typeof CURVE_SHAPES)[number];

// One lever over the levels: `from` until `start`, then `shape` towards `to`, reached at `end` and
// kept. `start` and `end` count as the levels do (ms or bubbles). Geometric changes by the same
// ratio every step.
export interface Curve {
  from: number;
  to: number;
  start: number;
  end: number;
  shape: CurveShape;
}

export const CURVE_PARTS = [
  'garbageDelay',
  'pushEvery',
  'pushRows',
  'aimLine',
  'landing',
  'scoreMultiplier',
] as const;
export type CurvePart = (typeof CURVE_PARTS)[number];

// `pushEvery` null: no rows pushed on any level
export type Curves = Record<Exclude<CurvePart, 'pushEvery'>, Curve> & { pushEvery: Curve | null };

export interface MessinessStep {
  from: number;
  messiness: Messiness;
}

// A level starts every `every` (ms or bubbles) from 0 to `until`; equal neighbours merge.
// `messiness`: where each one starts, the first at 0.
export interface LevelCurves {
  every: number;
  until: number;
  curves: Curves;
  messiness: MessinessStep[];
}

const LIMITS: Readonly<Record<CurvePart, { min: number; max: number }>> = {
  garbageDelay: LEVEL_LIMITS.garbageDelay,
  pushEvery: LEVEL_LIMITS.pushEvery,
  pushRows: LEVEL_LIMITS.pushRows,
  aimLine: LEVEL_LIMITS.shown,
  landing: LEVEL_LIMITS.shown,
  scoreMultiplier: LEVEL_LIMITS.scoreMultiplier,
};

const NAMES: Readonly<Record<CurvePart, string>> = {
  garbageDelay: 'garbage delay',
  pushEvery: 'push timer',
  pushRows: 'rows pushed',
  aimLine: 'aim line',
  landing: 'landing bubble',
  scoreMultiplier: 'points',
};

// `p`: how far along, from 0 to 1
const SHAPES: Readonly<Record<CurveShape, (from: number, to: number, p: number) => number>> = {
  linear: (from, to, p) => from + (to - from) * p,
  slowStart: (from, to, p) => from + (to - from) * p * p,
  fastStart: (from, to, p) => from + (to - from) * (1 - (1 - p) * (1 - p)),
  geometric: (from, to, p) => from * (to / from) ** p,
};

export function curveAt({ from, to, start, end, shape }: Curve, at: number): number {
  if (at <= start) return from;
  if (at >= end) return to;
  return Math.round(SHAPES[shape](from, to, (at - start) / (end - start)));
}

function messinessAt(steps: readonly MessinessStep[], at: number): Messiness {
  return steps.findLast((step) => step.from <= at)?.messiness ?? 'regular';
}

function sameLevel(a: Level, b: Level): boolean {
  return a.messiness === b.messiness && CURVE_PARTS.every((part) => a[part] === b[part]);
}

export function levelsFromCurves({ every, until, curves, messiness }: LevelCurves): Level[] {
  const levels: Level[] = [];
  for (let from = 0; from <= until; from += every) {
    const level: Level = {
      from,
      messiness: messinessAt(messiness, from),
      garbageDelay: curveAt(curves.garbageDelay, from),
      pushEvery: curves.pushEvery === null ? null : curveAt(curves.pushEvery, from),
      pushRows: curveAt(curves.pushRows, from),
      aimLine: curveAt(curves.aimLine, from),
      landing: curveAt(curves.landing, from),
      scoreMultiplier: curveAt(curves.scoreMultiplier, from),
    };
    const last = levels.at(-1);
    if (!last || !sameLevel(last, level)) levels.push(level);
  }
  return levels;
}

// Straight lines from the first level to the last, with the levels' own step and messiness: a
// start that generates the same table when the levels already were one.
export function curvesFromLevels(levels: readonly Level[]): LevelCurves | null {
  const [first, second] = levels;
  const last = levels.at(-1);
  if (!first || !last) return null;
  const line = (from: number, to: number): Curve => ({
    from,
    to,
    start: 0,
    end: last.from,
    shape: 'linear',
  });
  const pushFrom = first.pushEvery ?? last.pushEvery;
  const pushTo = last.pushEvery ?? first.pushEvery;
  return {
    every: second ? second.from - first.from : 30_000,
    until: last.from,
    curves: {
      garbageDelay: line(first.garbageDelay, last.garbageDelay),
      pushEvery: pushFrom === null || pushTo === null ? null : line(pushFrom, pushTo),
      pushRows: line(first.pushRows, last.pushRows),
      aimLine: line(first.aimLine, last.aimLine),
      landing: line(first.landing, last.landing),
      scoreMultiplier: line(first.scoreMultiplier, last.scoreMultiplier),
    },
    messiness: levels
      .filter((level, index) => level.messiness !== levels[index - 1]?.messiness)
      .map(({ from, messiness }) => ({ from, messiness })),
  };
}

function curveError(part: CurvePart, { from, to, start, end, shape }: Curve): string | null {
  const range = LIMITS[part];
  const name = NAMES[part];
  if (!isWholeIn(from, range) || !isWholeIn(to, range)) {
    return `The ${name} is a whole number from ${range.min} to ${range.max}.`;
  }
  if (!isWholeIn(start, LEVEL_LIMITS.from) || !isWholeIn(end, LEVEL_LIMITS.from)) {
    return `The ${name} starts and ends at whole numbers from 0 to ${LEVEL_LIMITS.from.max}.`;
  }
  if (end < start) return `The ${name} ends after it starts.`;
  if (shape === 'geometric' && (from === 0 || to === 0)) {
    return `A geometric ${name} needs values above 0.`;
  }
  return null;
}

// Null when the curves make a level table the settings can take
export function levelCurvesError({ every, until, curves, messiness }: LevelCurves): string | null {
  const { from, levels } = LEVEL_LIMITS;
  if (!isWholeIn(every, { min: 1, max: from.max })) {
    return `A level starts every whole number from 1 to ${from.max}.`;
  }
  if (!isWholeIn(until, from)) return `The last level starts at most at ${from.max}.`;
  if (Math.floor(until / every) + 1 > levels.max) {
    return `That's more than ${levels.max} levels: start one less often.`;
  }
  for (const part of CURVE_PARTS) {
    const curve = curves[part];
    const error = curve === null ? null : curveError(part, curve);
    if (error !== null) return error;
  }
  if (messiness[0]?.from !== 0) return 'The first messiness starts at 0.';
  if (
    messiness.some((step, index) => index > 0 && step.from <= (messiness[index - 1]?.from ?? 0))
  ) {
    return 'Each messiness starts after the one before.';
  }
  return null;
}
