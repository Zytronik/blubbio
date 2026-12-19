import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { RAINBOW } from './board';
import { type GameEdit, parseEditInput, parseGameEdit } from './edit';
import { type GameState, createGame, editFits, step } from './game';
import { DEFAULT_HANDLING, SPRINT_SETTINGS, VERSUS_SETTINGS } from './settings';
import { gameEdits } from './testing';

const EDITS: GameEdit[] = [
  { kind: 'cell', row: 0, col: 1, color: 2 },
  { kind: 'cell', row: 3, col: 0, color: null },
  { kind: 'current', color: RAINBOW },
  { kind: 'hold', color: null },
  { kind: 'hold', color: 3 },
  { kind: 'queue', index: 0, color: 1 },
  { kind: 'garbage', rows: 2 },
  { kind: 'clearGarbage' },
  { kind: 'rainbow', value: 5 },
  { kind: 'combo', value: 4 },
  { kind: 'level', value: 1 },
];

function edited(
  edit: GameEdit,
  state: GameState = createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, 7),
): GameState {
  return step(state, { t: 100, type: 'edit', edit }).state;
}

describe('edits', () => {
  it('parse as themselves, whatever their values', () => {
    fc.assert(
      fc.property(gameEdits, (edit) => {
        expect(parseGameEdit(edit)).toEqual({ ok: true, value: edit });
      }),
    );
  });

  it('refuse anything else without throwing', () => {
    fc.assert(
      fc.property(fc.anything(), (value) => {
        const parsed = parseGameEdit(value);
        if (parsed.ok) expect(parseGameEdit(parsed.value)).toEqual(parsed);
      }),
    );
  });

  it('are parsed, and anything else is refused', () => {
    for (const edit of EDITS) expect(parseGameEdit(edit)).toEqual({ ok: true, value: edit });
    expect(parseEditInput({ t: 3, type: 'edit', edit: EDITS[0] }).ok).toBe(true);
    for (const wrong of [
      null,
      { kind: 'cell', row: -1, col: 0, color: 1 },
      { kind: 'current', color: null },
      { kind: 'garbage', rows: 0 },
      { kind: 'garbage', rows: 21 },
      { kind: 'combo', value: 1.5 },
      { kind: 'teleport' },
    ]) {
      expect(parseGameEdit(wrong).ok).toBe(false);
    }
    expect(parseEditInput({ t: -1, type: 'edit', edit: EDITS[0] }).ok).toBe(false);
  });

  it('fit a game where it has the place and value', () => {
    const start = createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, 7);
    for (const edit of EDITS.filter(({ kind }) => kind !== 'level')) {
      expect(editFits(start, edit)).toBe(true);
    }
  });

  it('change the board, the bubbles, the garbage and the meters', () => {
    const start = createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, 7);
    expect(edited({ kind: 'cell', row: 0, col: 1, color: 2 }).board.rows[0]?.[1]).toBe(2);
    expect(edited({ kind: 'current', color: 3 }).current).toEqual({ color: 3, burning: false });
    expect(edited({ kind: 'hold', color: 1 }).hold).toEqual({ color: 1, burning: false });
    expect(edited({ kind: 'queue', index: 0, color: 1 }).queue[0]?.color).toBe(1);
    const garbage = edited({ kind: 'garbage', rows: 3 });
    expect(garbage.incoming).toHaveLength(3);
    expect(garbage.stats.garbageReceived).toBe(0);
    expect(edited({ kind: 'clearGarbage' }, garbage).incoming).toEqual([]);
    expect(edited({ kind: 'combo', value: 4 }).combo).toBe(4);
    const levels = {
      ...VERSUS_SETTINGS,
      levels: [...VERSUS_SETTINGS.levels, ...VERSUS_SETTINGS.levels],
    };
    expect(
      edited({ kind: 'level', value: 1 }, createGame(levels, DEFAULT_HANDLING, 7)),
    ).toMatchObject({
      level: 1,
      levelFrom: 100,
    });
    expect(start.board).toEqual(createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, 7).board);
  });

  it('drop the bubbles a cleared cell left floating', () => {
    let state = createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, 7);
    for (let col = 0; col < (state.board.rows[0]?.length ?? 0); col++) {
      state = edited({ kind: 'cell', row: 0, col, color: 0 }, state);
    }
    state = edited({ kind: 'cell', row: 1, col: 0, color: 1 }, state);
    for (let col = 0; col < (state.board.rows[0]?.length ?? 0); col++) {
      state = edited({ kind: 'cell', row: 0, col, color: null }, state);
    }
    expect(state.board.rows.flat().every((cell) => cell === null)).toBe(true);
  });

  it('do nothing where the game has no such place or value', () => {
    const start = step(createGame(SPRINT_SETTINGS, DEFAULT_HANDLING, 7), {
      t: 0,
      type: 'center',
    }).state;
    for (const edit of [
      { kind: 'cell', row: 999, col: 0, color: 1 },
      { kind: 'cell', row: 0, col: 999, color: 1 },
      { kind: 'cell', row: 0, col: 0, color: RAINBOW },
      { kind: 'current', color: 99 },
      { kind: 'queue', index: 999, color: 1 },
      { kind: 'level', value: 999 },
    ] satisfies GameEdit[]) {
      expect(edited(edit, start)).toEqual(step(start, { t: 100, type: 'center' }).state);
      expect(editFits(start, edit)).toBe(false);
    }
  });
});
