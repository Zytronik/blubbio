import type { Level, Messiness } from '@blubbio/game';

interface Range {
  min: number;
  max: number;
}

interface Named {
  name: string;
  label: string;
}

type FieldFor<V> = [V] extends [Messiness]
  ? Named & { kind: 'messiness' }
  : null extends V
    ? Named & { kind: 'numberOrNone'; range: Range; curve: true }
    : Named & { kind: 'number'; range: Range; curve: boolean };

export const LEVEL_COUNT = { min: 1, max: 100 } as const;

export const LEVEL_FIELDS = {
  from: {
    kind: 'number',
    name: 'start',
    label: 'Starts at (ms or bubbles)',
    range: { min: 0, max: 3_600_000 },
    curve: false,
  },
  messiness: { kind: 'messiness', name: 'messiness', label: 'Messiness' },
  garbageDelay: {
    kind: 'number',
    name: 'garbage delay',
    label: 'Garbage delay (ms)',
    range: { min: 0, max: 10_000 },
    curve: true,
  },
  pushEvery: {
    kind: 'numberOrNone',
    name: 'push timer',
    label: 'Push every (ms)',
    range: { min: 500, max: 600_000 },
    curve: true,
  },
  pushRows: {
    kind: 'number',
    name: 'rows pushed',
    label: 'Rows pushed',
    range: { min: 1, max: 10 },
    curve: true,
  },
  scoreMultiplier: {
    kind: 'number',
    name: 'points',
    label: 'Points (%)',
    range: { min: 0, max: 1000 },
    curve: true,
  },
  attackMultiplier: {
    kind: 'number',
    name: 'attack',
    label: 'Attack (%)',
    range: { min: 0, max: 1000 },
    curve: true,
  },
} as const satisfies { readonly [K in keyof Level]-?: FieldFor<Level[K]> };

type Fields = typeof LEVEL_FIELDS;
export type LevelField = Fields[keyof Fields];
export type LevelKey = keyof Fields;
export type LevelNumberKey = {
  [K in LevelKey]: Fields[K] extends { kind: 'number' } ? K : never;
}[LevelKey];
export type CurvePart = {
  [K in LevelKey]: Fields[K] extends { curve: true } ? K : never;
}[LevelKey];

export const LEVEL_KEYS = Object.keys(LEVEL_FIELDS) as readonly LevelKey[];

export const LEVEL_NUMBER_KEYS = LEVEL_KEYS.filter(
  (key): key is LevelNumberKey => LEVEL_FIELDS[key].kind === 'number',
);
export const CURVE_PARTS = LEVEL_KEYS.filter((key): key is CurvePart => {
  const field: LevelField = LEVEL_FIELDS[key];
  return field.kind !== 'messiness' && field.curve;
});
