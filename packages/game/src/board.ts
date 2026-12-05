import type { GameRules } from './settings';

export type Color = number;
// A rainbow on the board, which matches every color
export const RAINBOW: Color = -1;
export type Cell = Color | null;

export interface Board {
  topRowSmall: boolean;
  rows: Cell[][];
}

export interface CellRef {
  row: number;
  col: number;
}

export interface Point {
  x: number;
  y: number;
}

export const ROW_HEIGHT = Math.sqrt(3);

function totalRows(rules: GameRules): number {
  return rules.rows + rules.deathRows;
}

export function isSmallRow(board: Board, row: number): boolean {
  return board.topRowSmall !== (row % 2 === 1);
}

function rowLength(rules: GameRules, small: boolean): number {
  return small ? rules.columns - 1 : rules.columns;
}

export function emptyBoard(rules: GameRules): Board {
  const board: Board = { topRowSmall: false, rows: [] };
  for (let row = 0; row < totalRows(rules); row++) {
    board.rows.push(Array.from({ length: rowLength(rules, isSmallRow(board, row)) }, () => null));
  }
  return board;
}

export function cellCenter(board: Board, { row, col }: CellRef): Point {
  return { x: 2 * col + (isSmallRow(board, row) ? 2 : 1), y: 1 + row * ROW_HEIGHT };
}

export function cellAt(board: Board, { row, col }: CellRef): Cell {
  return board.rows[row]?.[col] ?? null;
}

export function setCell(board: Board, { row, col }: CellRef, cell: Cell): void {
  const cells = board.rows[row];
  if (cells === undefined || col < 0 || col >= cells.length) {
    throw new RangeError(`No cell at row ${row}, column ${col}`);
  }
  cells[col] = cell;
}

export function verticalNeighborColumns(col: number, small: boolean): [number, number] {
  return small ? [col, col + 1] : [col - 1, col];
}

export function neighbors(board: Board, cell: CellRef): CellRef[] {
  const result: CellRef[] = [];
  const add = (row: number, col: number): void => {
    const cells = board.rows[row];
    if (cells !== undefined && col >= 0 && col < cells.length) result.push({ row, col });
  };
  add(cell.row, cell.col - 1);
  add(cell.row, cell.col + 1);
  for (const col of verticalNeighborColumns(cell.col, isSmallRow(board, cell.row))) {
    add(cell.row - 1, col);
    add(cell.row + 1, col);
  }
  return result;
}

export function connectedCells(
  board: Board,
  starts: CellRef[],
  matches: (cell: Cell) => boolean,
): CellRef[] {
  const seen = new Set<string>();
  const found: CellRef[] = [];
  const stack = starts.filter((start) => matches(cellAt(board, start)));
  while (stack.length > 0) {
    const cell = stack.pop();
    if (cell === undefined) break;
    const key = `${cell.row},${cell.col}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(cell);
    for (const next of neighbors(board, cell)) {
      if (matches(cellAt(board, next))) stack.push(next);
    }
  }
  return found;
}

// What a shot of `color` at `target` clears: its group, jokers included, at `clearSize` or more.
// A rainbow takes every color its jokers touch, each group on its own.
export function clearedCells(
  board: Board,
  target: CellRef,
  color: Color,
  clearSize: number,
): CellRef[] {
  const groupOf = (of: Color): CellRef[] =>
    connectedCells(board, [target], (cell) => cell === of || cell === RAINBOW);
  const colors =
    color === RAINBOW
      ? new Set(
          groupOf(RAINBOW)
            .flatMap((cell) => neighbors(board, cell).map((next) => cellAt(board, next)))
            .filter((cell): cell is Color => cell !== null && cell !== RAINBOW),
        )
      : [color];
  const cleared = new Map<string, CellRef>();
  for (const of of colors) {
    const group = groupOf(of);
    if (group.length < clearSize) continue;
    for (const cell of group) cleared.set(`${cell.row},${cell.col}`, cell);
  }
  return [...cleared.values()];
}

export function allCells(board: Board): CellRef[] {
  return board.rows.flatMap((cells, row) => cells.map((_, col) => ({ row, col })));
}

export function floatingCells(board: Board): CellRef[] {
  const topRow = (board.rows[0] ?? []).map((_, col) => ({ row: 0, col }));
  const anchored = new Set(
    connectedCells(board, topRow, (cell) => cell !== null).map(({ row, col }) => `${row},${col}`),
  );
  return allCells(board).filter(
    (cell) => cellAt(board, cell) !== null && !anchored.has(`${cell.row},${cell.col}`),
  );
}

export function isBoardEmpty(board: Board): boolean {
  return board.rows.every((cells) => cells.every((cell) => cell === null));
}

export function reachesDeathRows(board: Board, rules: GameRules): boolean {
  return board.rows.slice(rules.rows).some((cells) => cells.some((cell) => cell !== null));
}

export function pushRow(board: Board, cells: Cell[]): void {
  const small = !board.topRowSmall;
  const expected = board.rows[1]?.length;
  if (expected !== undefined && cells.length !== expected) {
    throw new RangeError(`A ${small ? 'small' : 'full'} row has ${expected} cells`);
  }
  board.rows.unshift([...cells]);
  board.rows.pop();
  board.topRowSmall = small;
}
