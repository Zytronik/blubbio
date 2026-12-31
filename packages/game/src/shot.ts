import { shotDirection } from './aim';
import {
  type Board,
  type CellRef,
  type Point,
  ROW_HEIGHT,
  cellAt,
  cellCenter,
  neighbors,
} from './board';
import type { GameRules } from './settings';

export interface ShotPath {
  points: Point[];
  bounces: number;
  target: CellRef;
}

function timeToBubble(board: Board, from: Point, direction: Point, reach: number): number {
  const speedSquared = direction.x * direction.x + direction.y * direction.y;
  let soonest = Infinity;
  for (const [row, cells] of board.rows.entries()) {
    const first = cellCenter(board, { row, col: 0 });
    const y = from.y - first.y;
    for (let col = 0; col < cells.length; col++) {
      if (cells[col] === null) continue;
      const x = from.x - (first.x + 2 * col);
      const c = x * x + y * y - reach * reach;
      if (c <= 0) return 0;
      const b = x * direction.x + y * direction.y;
      const discriminant = b * b - speedSquared * c;
      if (discriminant < 0) continue;
      const t = (-b - Math.sqrt(discriminant)) / speedSquared;
      if (t >= 0 && t < soonest) soonest = t;
    }
  }
  return soonest;
}

export function traceShot(board: Board, rules: GameRules, angle: number): ShotPath {
  const hitbox = rules.flightHitbox;
  const leftWall = hitbox;
  const rightWall = 2 * rules.columns - hitbox;
  const ceiling = hitbox;
  const contact = 1 + hitbox;

  const direction = shotDirection(angle);
  let position: Point = { x: rules.columns, y: board.rows.length * ROW_HEIGHT - 1 };
  const points = [position];
  let bounces = 0;

  for (;;) {
    const from = position;
    const toBubble = timeToBubble(board, from, direction, contact);
    const toCeiling = (from.y - ceiling) / -direction.y;
    const toWall =
      direction.x > 0
        ? (rightWall - from.x) / direction.x
        : direction.x < 0
          ? (leftWall - from.x) / direction.x
          : Infinity;
    const travel = Math.min(toBubble, toCeiling, toWall);
    position = { x: from.x + direction.x * travel, y: from.y + direction.y * travel };
    points.push(position);
    if (travel === toBubble || travel === toCeiling) break;
    direction.x = -direction.x;
    bounces++;
  }

  return { points, bounces, target: snapToCell(board, position) };
}

function touchesBubble(board: Board, cell: CellRef): boolean {
  return neighbors(board, cell).some((next) => cellAt(board, next) !== null);
}

function snapToCell(board: Board, point: Point): CellRef {
  let best: CellRef | null = null;
  let bestDistance = Infinity;
  for (const [row, cells] of board.rows.entries()) {
    const first = cellCenter(board, { row, col: 0 });
    const y = first.y - point.y;
    for (let col = 0; col < cells.length; col++) {
      if (cells[col] !== null) continue;
      const x = first.x + 2 * col - point.x;
      const distance = x * x + y * y;
      if (distance >= bestDistance) continue;
      const cell = { row, col };
      if (row > 0 && !touchesBubble(board, cell)) continue;
      bestDistance = distance;
      best = cell;
    }
  }
  if (best === null) throw new RangeError('The board has no free cell');
  return best;
}
