import type { Level, Messiness } from '@blubbio/game';
import { LEVEL_COUNT } from './game-settings';
import { CURVE_PARTS, type CurvePart, LEVEL_FIELDS } from './level-fields';
import { isWholeIn } from './guards';

export const CURVE_SHAPES = ['linear', 'slowStart', 'fastStart', 'geometric'] as const;
export type CurveShape = (typeof CURVE_SHAPES)[number];

export interface Curve {
  from: number;
  to: number;
  start: number;
  end: number;
  shape: CurveShape;
}

export type Curves = {
  [K in CurvePart]: (typeof LEVEL_FIELDS)[K] extends { kind: 'numberOrNone' }
    ? Curve | null
    : Curve;
};

export interface MessinessStep {
  from: number;
  messiness: Messiness;
}

export interface LevelCurves {
  every: number;
  until: number;
  curves: Curves;
  messiness: MessinessStep[];
}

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
      scoreMultiplier: curveAt(curves.scoreMultiplier, from),
      attackMultiplier: curveAt(curves.attackMultiplier, from),
    };
    const last = levels.at(-1);
    if (!last || !sameLevel(last, level)) levels.push(level);
  }
  return levels;
}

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
      scoreMultiplier: line(first.scoreMultiplier, last.scoreMultiplier),
      attackMultiplier: line(first.attackMultiplier, last.attackMultiplier),
    },
    messiness: levels
      .filter((level, index) => level.messiness !== levels[index - 1]?.messiness)
      .map(({ from, messiness }) => ({ from, messiness })),
  };
}

function curveError(part: CurvePart, { from, to, start, end, shape }: Curve): string | null {
  const { range, name } = LEVEL_FIELDS[part];
  if (!isWholeIn(from, range) || !isWholeIn(to, range)) {
    return `The ${name} is a whole number from ${range.min} to ${range.max}.`;
  }
  const at = LEVEL_FIELDS.from.range;
  if (!isWholeIn(start, at) || !isWholeIn(end, at)) {
    return `The ${name} starts and ends at whole numbers from 0 to ${at.max}.`;
  }
  if (end < start) return `The ${name} ends after it starts.`;
  if (shape === 'geometric' && (from === 0 || to === 0)) {
    return `A geometric ${name} needs values above 0.`;
  }
  return null;
}

export function levelCurvesError({ every, until, curves, messiness }: LevelCurves): string | null {
  const from = LEVEL_FIELDS.from.range;
  const levels = LEVEL_COUNT;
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
