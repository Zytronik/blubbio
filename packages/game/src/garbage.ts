import {
  type Board,
  type Cell,
  type Color,
  connectedCells,
  isSmallRow,
  verticalNeighborColumns,
} from './board';
import { type GameSettings, MESSINESS, type Messiness } from './settings';
import { type Rng, randomInt, takeRandom } from './rng';

/** A generated garbage row waiting to land */
export interface GarbageRow {
  cells: Color[];
  /** Size of each cell's color group, so the row above won't make it a triple */
  groupSizes: number[];
}

/** What a new row is built on: the row below it, with the size of each cell's color group */
interface RowBelow {
  cells: Cell[];
  small: boolean;
  /** Cells in the same group share an id */
  group: number[];
  size: number[];
}

export function rowBelowFromBoard(board: Board, row: number): RowBelow {
  const cells = board.rows[row] ?? [];
  const group = cells.map(() => -1);
  const size = cells.map(() => 0);
  cells.forEach((color, col) => {
    if (color === null || group[col] !== -1) return;
    const members = connectedCells(board, [{ row, col }], (cell) => cell === color);
    for (const member of members) {
      if (member.row !== row) continue;
      group[member.col] = col;
      size[member.col] = members.length;
    }
  });
  return { cells, small: isSmallRow(board, row), group, size };
}

/**
 * Neighbors of one color share a group. Cells joined only through the row below count as separate
 * groups, which overestimates their size: never a triple, at worst one pair less.
 */
export function rowBelowFromGarbage(garbage: GarbageRow, columns: number): RowBelow {
  const group = garbage.cells.map((_, col) => col);
  garbage.cells.forEach((color, col) => {
    if (garbage.cells[col - 1] === color) group[col] = group[col - 1] ?? col;
  });
  return {
    cells: garbage.cells,
    small: garbage.cells.length < columns,
    group,
    size: garbage.groupSizes,
  };
}

/**
 * A garbage row above `below`. It never makes three connected bubbles of one color; `messiness`
 * sets how many colors it uses and how many pairs it forms.
 */
export function generateGarbageRow(
  below: RowBelow,
  messiness: Messiness,
  colorCount: number,
  rng: Rng,
): GarbageRow {
  const small = !below.small;
  const length = small ? below.cells.length - 1 : below.cells.length + 1;
  const { colors, pairs } = MESSINESS[messiness];
  const allColors = Array.from({ length: colorCount }, (_, color) => color);
  if (messiness === 'v1') return v1GarbageRow(length, allColors.slice(0, colors), rng);

  const belowColors = allColors.filter((color) => below.cells.includes(color));
  const pool = messiness === 'copyClean' && belowColors.length > 0 ? belowColors : [...allColors];
  const drawn: Color[] = [];
  while (drawn.length < colors && pool.length > 0) drawn.push(takeRandom(rng, pool));
  const chosen = drawn.toSorted((a, b) => a - b);
  // Each chosen color is used once before any repeats, to spread them out.
  let palette = [...chosen];

  const cells: Cell[] = Array.from({ length }, () => null);
  const group = Array.from({ length }, () => -1);
  const belowGroup = [...below.group];
  const sizes = new Map<number, number>();
  belowGroup.forEach((id, col) => sizes.set(id, below.size[col] ?? 0));
  let nextGroup = Math.max(-1, ...belowGroup) + 1;

  /** Ids of the same-colored groups a bubble at `col` would touch */
  const touchedGroups = (col: number, color: Color): Set<number> => {
    const touched = new Set<number>();
    for (const side of [col - 1, col + 1]) {
      if (cells[side] === color) touched.add(group[side] ?? -1);
    }
    for (const under of verticalNeighborColumns(col, small)) {
      if (below.cells[under] === color) touched.add(belowGroup[under] ?? -1);
    }
    return touched;
  };
  const groupSize = (col: number, color: Color): number =>
    1 + [...touchedGroups(col, color)].reduce((sum, id) => sum + (sizes.get(id) ?? 0), 0);

  /** Prefers the palette, then the chosen colors, then any color. */
  const pick = (col: number, wanted: number): Color | null => {
    for (const candidates of [palette, chosen, allColors]) {
      const fitting = candidates.filter((color) => groupSize(col, color) === wanted);
      if (fitting.length > 0) return takeRandom(rng, fitting);
    }
    return null;
  };

  const positions = Array.from({ length }, (_, col) => col);
  for (let placed = 0; placed < length; placed++) {
    const col = takeRandom(rng, positions);
    const wantsPair = placed >= length - pairs;
    // Only when every color would make a triple does garbage allow one: the smallest possible.
    const color =
      (wantsPair ? pick(col, 2) : null) ??
      pick(col, 1) ??
      smallestGroupColor(allColors, (option) => groupSize(col, option));

    // Every group it touches merges into one.
    const touched = touchedGroups(col, color);
    const size = groupSize(col, color);
    const id = nextGroup++;
    cells[col] = color;
    group[col] = id;
    for (const ids of [group, belowGroup]) {
      ids.forEach((old, i) => {
        if (touched.has(old)) ids[i] = id;
      });
    }
    sizes.set(id, size);
    palette = palette.filter((option) => option !== color);
    if (palette.length === 0) palette = [...chosen];
  }

  return {
    cells: cells.map((cell) => cell ?? 0),
    groupSizes: group.map((id) => sizes.get(id) ?? 1),
  };
}

/** The first version's row: a pair of one color at a random spot, the rest any other color */
function v1GarbageRow(length: number, colors: Color[], rng: Rng): GarbageRow {
  const others = [...colors];
  const pairColor = takeRandom(rng, others);
  const pairAt = randomInt(rng, length - 1);
  const cells = Array.from({ length }, (_, col) =>
    col === pairAt || col === pairAt + 1 ? pairColor : (others[randomInt(rng, others.length)] ?? 0),
  );
  return { cells, groupSizes: runLengths(cells) };
}

/** Each cell's run of one color within the row */
function runLengths(cells: Color[]): number[] {
  const sizes: number[] = [];
  let start = 0;
  cells.forEach((color, col) => {
    if (cells[col + 1] === color) return;
    sizes.push(...Array.from({ length: col - start + 1 }, () => col - start + 1));
    start = col + 1;
  });
  return sizes;
}

function smallestGroupColor(colors: Color[], sizeOf: (color: Color) => number): Color {
  return colors.reduce((best, color) => (sizeOf(color) < sizeOf(best) ? color : best));
}

/** Fills the top rows bottom-up, so each row is built on the one below it. */
export function prefillBoard(board: Board, settings: GameSettings, rng: Rng): void {
  const rows = Math.min(settings.prefillRows, board.rows.length - 1);
  for (let row = rows - 1; row >= 0; row--) {
    const below = rowBelowFromBoard(board, row + 1);
    board.rows[row] = generateGarbageRow(
      below,
      settings.prefillMessiness,
      settings.rules.colors,
      rng,
    ).cells;
  }
}
