import type { GameSettings } from './settings';

/** A bubble color, `0` to `colors - 1` */
export type Color = number;
export type Cell = Color | null;

/**
 * Rows from the top. Rows alternate between full (`columns` cells) and small (one less, shifted by
 * half a bubble). Garbage pushes in from the top, flipping which rows are small.
 */
export interface Board {
  topRowSmall: boolean;
  rows: Cell[][];
}

export interface CellRef {
  row: number;
  col: number;
}

/** In bubble radii: a bubble is 2 wide, and rows are √3 apart, as on a hexagonal grid. */
export interface Point {
  x: number;
  y: number;
}

export const ROW_HEIGHT = Math.sqrt(3);

export function totalRows(settings: GameSettings): number {
  return settings.rows + settings.deathRows;
}

export function isSmallRow(board: Board, row: number): boolean {
  return board.topRowSmall !== (row % 2 === 1);
}

export function rowLength(settings: GameSettings, small: boolean): number {
  return small ? settings.columns - 1 : settings.columns;
}

export function emptyBoard(settings: GameSettings): Board {
  const board: Board = { topRowSmall: false, rows: [] };
  for (let row = 0; row < totalRows(settings); row++) {
    board.rows.push(
      Array.from({ length: rowLength(settings, isSmallRow(board, row)) }, () => null),
    );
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

/** Columns of the touching cells in the row above or below, given the row's own size */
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

/** Every cell connected to one of `starts` through cells that match, matching starts included */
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

export function allCells(board: Board): CellRef[] {
  return board.rows.flatMap((cells, row) => cells.map((_, col) => ({ row, col })));
}

/** Bubbles no longer connected to the top row */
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

/** Whether any bubble sits in the death rows */
export function reachesDeathRows(board: Board, settings: GameSettings): boolean {
  return board.rows.slice(settings.rows).some((cells) => cells.some((cell) => cell !== null));
}

/** Pushes a row in at the top; every row moves down one and the bottom row falls off. */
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
