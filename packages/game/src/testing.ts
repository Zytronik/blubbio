import * as fc from 'fast-check';
import { type Color, RAINBOW, emptyBoard } from './board';
import { type GameEdit, MAX_EDIT_GARBAGE, MAX_EDIT_VALUE } from './edit';
import type { GameInput, GameState, PlayerInput, RecordedInput } from './game';
import { MESSINESS } from './settings';

export type Bubbles = Record<number, Record<number, Color>>;

export function withBubbles(
  state: GameState,
  bubbles: Bubbles,
  current: Color,
  burning = false,
): GameState {
  const board = emptyBoard(state.settings.rules);
  for (const [row, cols] of Object.entries(bubbles)) {
    for (const [col, color] of Object.entries(cols)) {
      const cells = board.rows[Number(row)];
      if (cells) cells[Number(col)] = color;
    }
  }
  return { ...state, board, current: { color: current, burning } };
}

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const time = fc.nat({ max: 120_000 });
const color = fc.integer({ min: RAINBOW, max: 7 });
const editValue = fc.oneof(fc.constantFrom(0, MAX_EDIT_VALUE), fc.nat({ max: MAX_EDIT_VALUE }));

export const gameEdits: fc.Arbitrary<GameEdit> = fc.oneof(
  fc.record({
    kind: fc.constant('cell' as const),
    row: fc.nat({ max: 20 }),
    col: fc.nat({ max: 10 }),
    color: fc.option(color, { nil: null }),
  }),
  fc.record({ kind: fc.constant('current' as const), color }),
  fc.record({ kind: fc.constant('hold' as const), color: fc.option(color, { nil: null }) }),
  fc.record({ kind: fc.constant('queue' as const), index: fc.nat({ max: 8 }), color }),
  fc.record({
    kind: fc.constant('garbage' as const),
    rows: fc.integer({ min: 1, max: MAX_EDIT_GARBAGE }),
  }),
  fc.record({ kind: fc.constant('clearGarbage' as const) }),
  fc.record({
    kind: fc.constantFrom('rainbow' as const, 'combo' as const, 'level' as const),
    value: editValue,
  }),
);

const playerInputs: fc.Arbitrary<PlayerInput> = fc.oneof(
  {
    arbitrary: fc.record({
      t: time,
      type: fc.constantFrom('press' as const, 'release' as const),
      control: fc.constantFrom('left' as const, 'right' as const, 'toggle' as const),
    }),
    weight: 4,
  },
  {
    arbitrary: fc.record({
      t: time,
      type: fc.constantFrom(
        'center' as const,
        'mirror' as const,
        'hold' as const,
        'rainbow' as const,
      ),
    }),
    weight: 2,
  },
  { arbitrary: fc.record({ t: time, type: fc.constant('shoot' as const) }), weight: 4 },
);

const recordedInputs: fc.Arbitrary<RecordedInput> = fc.oneof(
  { arbitrary: playerInputs, weight: 9 },
  {
    arbitrary: fc.record({ t: time, type: fc.constant('edit' as const), edit: gameEdits }),
    weight: 1,
  },
);

const gameInputs: fc.Arbitrary<GameInput> = fc.oneof(
  { arbitrary: recordedInputs, weight: 9 },
  {
    arbitrary: fc.record(
      {
        t: time,
        type: fc.constant('garbage' as const),
        rows: fc.integer({ min: 1, max: 40 }),
        messiness: fc.constantFrom(...MESSINESS),
      },
      { requiredKeys: ['t', 'type', 'rows'] },
    ),
    weight: 1,
  },
);

function inOrder<T extends { t: number }>(input: fc.Arbitrary<T>): fc.Arbitrary<T[]> {
  return fc.array(input, { maxLength: 150 }).map((inputs) => inputs.toSorted((a, b) => a.t - b.t));
}

export const gameInputLists = inOrder(gameInputs);
export const recordedInputLists = inOrder(recordedInputs);
