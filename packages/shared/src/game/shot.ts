import { shotDirection } from './aim';
import {
  type Board,
  type CellRef,
  type Point,
  ROW_HEIGHT,
  allCells,
  cellAt,
  cellCenter,
  neighbors,
} from './board';
import type { GameSettings } from './settings';

export interface ShotPath {
  /** From the cannon, through every wall bounce, to where the bubble stops */
  points: Point[];
  bounces: number;
  /** The empty cell the bubble snaps into */
  target: CellRef;
}

function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

/** Distance along `direction` until the bubble touches `center`, or `Infinity` */
function timeToTouch(from: Point, direction: Point, center: Point, reach: number): number {
  const offset = { x: from.x - center.x, y: from.y - center.y };
  const c = dot(offset, offset) - reach * reach;
  if (c <= 0) return 0;
  const b = dot(offset, direction);
  const discriminant = b * b - dot(direction, direction) * c;
  if (discriminant < 0) return Infinity;
  const t = (-b - Math.sqrt(discriminant)) / dot(direction, direction);
  return t >= 0 ? t : Infinity;
}

/**
 * Where a shot at `angle` millidegrees goes. Solved exactly per straight segment instead of moving
 * the bubble in small steps.
 */
export function traceShot(board: Board, settings: GameSettings, angle: number): ShotPath {
  const hitbox = settings.flightHitbox;
  const leftWall = hitbox;
  const rightWall = 2 * settings.columns - hitbox;
  const ceiling = hitbox;
  // A board bubble's full radius plus the flying bubble's hitbox
  const contact = 1 + hitbox;
  const bubbles = allCells(board)
    .filter((cell) => cellAt(board, cell) !== null)
    .map((cell) => cellCenter(board, cell));

  const direction = shotDirection(angle);
  // A radius above the board's bottom edge
  let position: Point = { x: settings.columns, y: board.rows.length * ROW_HEIGHT - 1 };
  const points = [position];
  let bounces = 0;

  for (;;) {
    const from = position;
    const toBubble = Math.min(
      ...bubbles.map((center) => timeToTouch(from, direction, center, contact)),
    );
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

/** The nearest empty cell that touches a bubble or the ceiling */
function snapToCell(board: Board, point: Point): CellRef {
  let best: CellRef | null = null;
  let bestDistance = Infinity;
  for (const cell of allCells(board)) {
    if (cellAt(board, cell) !== null) continue;
    const attached =
      cell.row === 0 || neighbors(board, cell).some((next) => cellAt(board, next) !== null);
    if (!attached) continue;
    const center = cellCenter(board, cell);
    const offset = { x: center.x - point.x, y: center.y - point.y };
    const distance = dot(offset, offset);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = cell;
    }
  }
  if (best === null) throw new RangeError('The board has no free cell');
  return best;
}
