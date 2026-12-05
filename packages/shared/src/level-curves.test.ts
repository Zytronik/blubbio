import type { Level } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import {
  type Curve,
  type LevelCurves,
  curveAt,
  curvesFromLevels,
  levelCurvesError,
  levelsFromCurves,
} from './level-curves';

function flat(value: number): Curve {
  return { from: value, to: value, start: 0, end: 0, shape: 'linear' };
}

const PUSH_EVERY: Curve = { from: 8000, to: 1000, start: 0, end: 390_000, shape: 'geometric' };

// Survival's first template as curves: a row every 8 s down to 1 s by 6:30, more rows per push
// from 3:00 to 5:00, messier every minute
const SURVIVAL: LevelCurves = {
  every: 30_000,
  until: 390_000,
  curves: {
    garbageDelay: flat(1000),
    pushEvery: PUSH_EVERY,
    pushRows: { from: 1, to: 3, start: 180_000, end: 300_000, shape: 'linear' },
    aimLine: flat(100),
    landing: flat(100),
    scoreMultiplier: flat(100),
  },
  messiness: [
    { from: 0, messiness: 'clean' },
    { from: 60_000, messiness: 'regular' },
    { from: 120_000, messiness: 'bad' },
    { from: 180_000, messiness: 'worst' },
  ],
};

describe('level curves', () => {
  it('holds, follows its shape, then holds again', () => {
    const curve: Curve = { from: 0, to: 100, start: 100, end: 200, shape: 'linear' };
    expect([0, 100, 150, 200, 300].map((at) => curveAt(curve, at))).toEqual([0, 0, 50, 100, 100]);
    expect(curveAt({ ...curve, shape: 'slowStart' }, 150)).toBe(25);
    expect(curveAt({ ...curve, shape: 'fastStart' }, 150)).toBe(75);
    const halving: Curve = { from: 8000, to: 1000, start: 0, end: 300, shape: 'geometric' };
    expect([0, 100, 200, 300].map((at) => curveAt(halving, at))).toEqual([8000, 4000, 2000, 1000]);
  });

  it('samples a level every step and merges equal neighbours', () => {
    const levels = levelsFromCurves(SURVIVAL);
    expect(levels.map((level) => level.from)).toEqual(
      Array.from({ length: 14 }, (_, index) => index * 30_000),
    );
    expect(levels.map((level) => level.pushEvery)).toEqual([
      8000, 6817, 5810, 4951, 4219, 3595, 3064, 2611, 2225, 1896, 1616, 1377, 1173, 1000,
    ]);
    expect(levels.map((level) => level.pushRows)).toEqual([
      1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 3,
    ]);
    expect(levels.map((level) => level.messiness).slice(0, 7)).toEqual([
      'clean',
      'clean',
      'regular',
      'regular',
      'bad',
      'bad',
      'worst',
    ]);
    const calm = { ...SURVIVAL, curves: { ...SURVIVAL.curves, pushEvery: null } };
    const merged = levelsFromCurves(calm);
    expect(merged.map((level) => level.from)).toEqual([
      0, 60_000, 120_000, 180_000, 210_000, 270_000,
    ]);
    expect(merged.every((level) => level.pushEvery === null)).toBe(true);
  });

  it('starts from straight lines that give the same levels back', () => {
    const level: Level = {
      from: 0,
      messiness: 'clean',
      garbageDelay: 1000,
      pushEvery: null,
      pushRows: 1,
      aimLine: 100,
      landing: 100,
      scoreMultiplier: 100,
    };
    const levels: Level[] = [
      level,
      { ...level, from: 30_000, garbageDelay: 800, scoreMultiplier: 150 },
      { ...level, from: 60_000, messiness: 'bad', garbageDelay: 600, scoreMultiplier: 200 },
    ];
    const curves = curvesFromLevels(levels);
    expect(curves).not.toBeNull();
    if (curves) expect(levelsFromCurves(curves)).toEqual(levels);
    expect(curvesFromLevels([])).toBeNull();
  });

  it('refuses curves that make no level table', () => {
    expect(levelCurvesError(SURVIVAL)).toBeNull();
    expect(levelCurvesError({ ...SURVIVAL, every: 0 })).toMatch('every');
    expect(levelCurvesError({ ...SURVIVAL, every: 1000 })).toMatch('less often');
    const tooFast = { ...PUSH_EVERY, to: 100 };
    expect(
      levelCurvesError({ ...SURVIVAL, curves: { ...SURVIVAL.curves, pushEvery: tooFast } }),
    ).toMatch('push timer');
    const backwards = { ...SURVIVAL.curves.pushRows, end: 0 };
    expect(
      levelCurvesError({ ...SURVIVAL, curves: { ...SURVIVAL.curves, pushRows: backwards } }),
    ).toMatch('ends after it starts');
    const fading = { from: 100, to: 0, start: 0, end: 60_000, shape: 'geometric' } as const;
    expect(
      levelCurvesError({ ...SURVIVAL, curves: { ...SURVIVAL.curves, aimLine: fading } }),
    ).toMatch('above 0');
    expect(levelCurvesError({ ...SURVIVAL, messiness: [] })).toMatch('starts at 0');
    const late = [...SURVIVAL.messiness, { from: 60_000, messiness: 'bad' as const }];
    expect(levelCurvesError({ ...SURVIVAL, messiness: late })).toMatch('after the one before');
  });
});
