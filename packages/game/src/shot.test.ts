import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type Board,
  type Cell,
  type CellRef,
  type Point,
  ROW_HEIGHT,
  allCells,
  cellAt,
  cellCenter,
  connectedCells,
  emptyBoard,
  floatingCells,
  neighbors,
} from './board';
import { type GameRules, SPRINT_SETTINGS } from './settings';
import { traceShot } from './shot';

interface Shot {
  board: Board;
  rules: GameRules;
  angle: number;
}

const cells: fc.Arbitrary<Cell> = fc.option(fc.integer({ min: -1, max: 7 }), {
  freq: 2,
  nil: null,
});

const shots: fc.Arbitrary<Shot> = fc
  .record({
    columns: fc.integer({ min: 4, max: 16 }),
    filledRows: fc.integer({ min: 0, max: 12 }),
    emptyRows: fc.integer({ min: 2, max: 8 }),
    topRowSmall: fc.boolean(),
    flightHitbox: fc.constantFrom(0.05, 0.5, 0.75, 1),
    angle: fc.integer({ min: 5_000, max: 175_000 }),
  })
  .chain(({ columns, filledRows, emptyRows, topRowSmall, flightHitbox, angle }) => {
    const rowOf = (row: number): fc.Arbitrary<Cell[]> => {
      const length = topRowSmall === (row % 2 === 0) ? columns - 1 : columns;
      const cell = row < filledRows ? cells : fc.constant(null);
      return fc.array(cell, { minLength: length, maxLength: length });
    };
    const rows = Array.from({ length: filledRows + emptyRows }, (_, row) => rowOf(row));
    return fc.tuple(...rows).map((filled) => ({
      board: { topRowSmall, rows: filled },
      rules: { ...SPRINT_SETTINGS.rules, columns, flightHitbox },
      angle,
    }));
  });

function distance(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function distanceToLine(point: Point, from: Point, to: Point): number {
  const length = distance(from, to);
  if (length === 0) return distance(point, from);
  const along =
    ((point.x - from.x) * (to.x - from.x) + (point.y - from.y) * (to.y - from.y)) / length ** 2;
  const share = Math.min(Math.max(along, 0), 1);
  return distance(point, {
    x: from.x + share * (to.x - from.x),
    y: from.y + share * (to.y - from.y),
  });
}

function bubblesOf(board: Board): CellRef[] {
  return allCells(board).filter((cell) => cellAt(board, cell) !== null);
}

const ROUNDING = 1e-6;

describe('a shot on any board', () => {
  it('flies until it first touches a bubble or the ceiling', async () => {
    await fc.assert(
      fc.property(shots, ({ board, rules, angle }) => {
        const { points, bounces } = traceShot(board, rules, angle);
        const contact = 1 + rules.flightHitbox;
        const centers = bubblesOf(board).map((cell) => cellCenter(board, cell));
        const end = points.at(-1) ?? { x: NaN, y: NaN };
        expect(points[0]).toEqual({ x: rules.columns, y: board.rows.length * ROW_HEIGHT - 1 });
        expect(bounces).toBe(points.length - 2);
        for (const [index, to] of points.slice(1).entries()) {
          const from = points[index] ?? to;
          for (const center of centers) {
            expect(distanceToLine(center, from, to)).toBeGreaterThan(contact - ROUNDING);
          }
        }
        const nearest = Math.min(...centers.map((center) => distance(center, end)));
        expect(Math.min(nearest - contact, end.y - rules.flightHitbox)).toBeLessThan(ROUNDING);
      }),
    );
  });

  it('lands in the nearest free cell that touches a bubble or the ceiling', async () => {
    await fc.assert(
      fc.property(shots, ({ board, rules, angle }) => {
        const { points, target } = traceShot(board, rules, angle);
        const end = points.at(-1) ?? { x: NaN, y: NaN };
        const free = allCells(board).filter(
          (cell) =>
            cellAt(board, cell) === null &&
            (cell.row === 0 || neighbors(board, cell).some((next) => cellAt(board, next) !== null)),
        );
        const distances = free.map((cell) => distance(cellCenter(board, cell), end));
        expect(free).toContainEqual(target);
        expect(distance(cellCenter(board, target), end)).toBe(Math.min(...distances));
      }),
    );
  });

  it('lands in the left one of two equally near cells', () => {
    const rules = { ...SPRINT_SETTINGS.rules, columns: 8 };
    expect(traceShot(emptyBoard(rules), rules, 90_000).target).toEqual({ row: 0, col: 3 });
  });

  it('stops where it starts when a bubble is already in the way', () => {
    const { rules } = SPRINT_SETTINGS;
    const board = emptyBoard(rules);
    const last = board.rows.length - 1;
    board.rows[last] = Array.from(board.rows[last] ?? [], () => 0);
    const { points, bounces } = traceShot(board, rules, 90_000);
    expect(points[1]).toEqual(points[0]);
    expect(bounces).toBe(0);
  });
});

describe('floating bubbles', () => {
  it('are the ones no chain of bubbles joins to the top row, from top to bottom', async () => {
    await fc.assert(
      fc.property(shots, ({ board }) => {
        const hangs = (cell: CellRef): boolean =>
          connectedCells(board, [cell], (color) => color !== null).some(({ row }) => row === 0);
        expect(floatingCells(board)).toEqual(bubblesOf(board).filter((cell) => !hangs(cell)));
      }),
    );
  });
});
