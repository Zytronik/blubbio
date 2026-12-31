import {
  type Board,
  type Color,
  RAINBOW,
  connectedCells,
  isSmallRow,
  verticalNeighborColumns,
} from './board';
import {
  MESSINESS,
  type GameSettings,
  type Messiness,
  type MessinessLevel,
  type MessinessWeights,
} from './settings';
import { type Rng, randomInt, takeRandom } from './rng';

export interface GarbageRow {
  readonly cells: readonly Color[];
  readonly groupSizes: readonly number[];
}

interface Group {
  readonly color: Color;
  readonly size: number;
}

interface RowBelow {
  small: boolean;
  groups: readonly (Group | null)[];
}

export function rowBelowFromBoard(board: Board, row: number): RowBelow {
  const cells = board.rows[row] ?? [];
  const groups: (Group | null)[] = cells.map(() => null);
  cells.forEach((color, col) => {
    if (color === null || color === RAINBOW || groups[col] !== null) return;
    const members = connectedCells(board, [{ row, col }], (cell) => cell === color);
    const group = { color, size: members.length };
    for (const member of members) if (member.row === row) groups[member.col] = group;
  });
  return { small: isSmallRow(board, row), groups };
}

export function rowBelowFromGarbage(garbage: GarbageRow, columns: number): RowBelow {
  const groups: Group[] = [];
  garbage.cells.forEach((color, col) => {
    const left = groups[col - 1];
    groups.push(left?.color === color ? left : { color, size: garbage.groupSizes[col] ?? 1 });
  });
  return { small: garbage.cells.length < columns, groups };
}

export function generateGarbageRow(
  below: RowBelow,
  messiness: Messiness,
  level: MessinessLevel,
  colorCount: number,
  rng: Rng,
): GarbageRow {
  const small = !below.small;
  const length = below.groups.length + (small ? -1 : 1);
  const { colors, pairs } = level;
  const allColors = Array.from({ length: colorCount }, (_, color) => color);
  if (messiness === 'v1') return v1GarbageRow(length, allColors.slice(0, colors), rng);

  const belowColors = allColors.filter((color) =>
    below.groups.some((group) => group?.color === color),
  );
  const pool = messiness === 'copyClean' && belowColors.length > 0 ? belowColors : [...allColors];
  const drawn: Color[] = [];
  while (drawn.length < colors && pool.length > 0) drawn.push(takeRandom(rng, pool));
  const chosen = drawn.toSorted((a, b) => a - b);
  let palette = [...chosen];

  const groups: (Group | null)[] = Array.from({ length }, () => null);
  const belowGroups = [...below.groups];

  const pick = (sizeWith: number[], wanted: number): Color | null => {
    for (const candidates of [palette, chosen, allColors]) {
      const fitting = candidates.filter((color) => sizeWith[color] === wanted);
      if (fitting.length > 0) return takeRandom(rng, fitting);
    }
    return null;
  };

  const positions = groups.map((_, col) => col);
  for (let placed = 0; placed < length; placed++) {
    const col = takeRandom(rng, positions);
    const [underLeft, underRight] = verticalNeighborColumns(col, small);
    const touching = new Set([
      groups[col - 1],
      groups[col + 1],
      belowGroups[underLeft],
      belowGroups[underRight],
    ]);
    const sizeWith = allColors.map(() => 1);
    for (const group of touching) {
      if (group) sizeWith[group.color] = (sizeWith[group.color] ?? 1) + group.size;
    }
    const wantsPair = placed >= length - pairs;
    const color =
      (wantsPair ? pick(sizeWith, 2) : null) ??
      pick(sizeWith, 1) ??
      sizeWith.indexOf(Math.min(...sizeWith));

    const joined: Group = { color, size: sizeWith[color] ?? 1 };
    groups[col] = joined;
    for (const group of touching) {
      if (group?.color !== color) continue;
      for (const row of [groups, belowGroups]) {
        row.forEach((old, i) => {
          if (old === group) row[i] = joined;
        });
      }
    }
    palette = palette.filter((option) => option !== color);
    if (palette.length === 0) palette = [...chosen];
  }

  return {
    cells: groups.map((group) => group?.color ?? 0),
    groupSizes: groups.map((group) => group?.size ?? 1),
  };
}

function v1GarbageRow(length: number, colors: Color[], rng: Rng): GarbageRow {
  const others = [...colors];
  const pairColor = takeRandom(rng, others);
  const pairAt = randomInt(rng, length - 1);
  const cells = Array.from({ length }, (_, col) =>
    col === pairAt || col === pairAt + 1 ? pairColor : (others[randomInt(rng, others.length)] ?? 0),
  );
  return { cells, groupSizes: runLengths(cells) };
}

function runLengths(cells: Color[]): number[] {
  return cells.map((color, col) => {
    let first = col;
    let last = col;
    while (cells[first - 1] === color) first--;
    while (cells[last + 1] === color) last++;
    return last - first + 1;
  });
}

export function prefillBoard(board: Board, settings: GameSettings, rng: Rng): void {
  const rows = Math.min(settings.prefillRows, board.rows.length - 1);
  for (let row = rows - 1; row >= 0; row--) {
    const below = rowBelowFromBoard(board, row + 1);
    const messiness = weightedMessiness(settings.prefillMessiness, rng);
    board.rows[row] = generateGarbageRow(
      below,
      messiness,
      settings.messiness[messiness],
      settings.rules.colors,
      rng,
    ).cells;
  }
}

function weightedMessiness(weights: MessinessWeights, rng: Rng): Messiness {
  let roll = randomInt(
    rng,
    MESSINESS.reduce((total, level) => total + weights[level], 0),
  );
  for (const level of MESSINESS) {
    roll -= weights[level];
    if (roll < 0) return level;
  }
  throw new Error('The messiness weights add up to nothing');
}
