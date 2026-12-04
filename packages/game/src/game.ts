import { type Aim, STRAIGHT_UP, angleAt, settleAim } from './aim';
import {
  type Board,
  type CellRef,
  type Color,
  type Point,
  cellAt,
  connectedCells,
  emptyBoard,
  floatingCells,
  isBoardEmpty,
  pushRow,
  reachesDeathRows,
  setCell,
} from './board';
import {
  type GarbageRow,
  generateGarbageRow,
  prefillBoard,
  rowBelowFromBoard,
  rowBelowFromGarbage,
} from './garbage';
import { type Rng, seedStreams, takeRandom } from './rng';
import type { AttackTable, GameSettings, HandlingSettings, Messiness } from './settings';
import { type ShotPath, traceShot } from './shot';

export const GAME_OUTCOMES = ['won', 'lost'] as const;
export type GameOutcome = (typeof GAME_OUTCOMES)[number];

export interface GameState {
  settings: GameSettings;
  handling: HandlingSettings;
  t: number;
  status: 'playing' | GameOutcome;
  endedAt: number | null;
  board: Board;
  current: Color;
  hold: Color | null;
  queue: Color[];
  rng: { bubbles: Rng; garbage: Rng };
  aim: Aim;
  incoming: IncomingGarbage[];
  combo: number;
  stats: GameStats;
}

export interface IncomingGarbage extends GarbageRow {
  landsAt: number;
}

export interface GameStats {
  shots: number;
  cleared: number;
  dropped: number;
  wallBounceClears: number;
  perfectClears: number;
  maxCombo: number;
  attack: number;
  garbageReceived: number;
}

export type AimControl = 'left' | 'right' | 'toggle';

export type PlayerInput =
  | { t: number; type: 'press' | 'release'; control: AimControl }
  | { t: number; type: 'center' | 'mirror' | 'shoot' | 'hold' };

export type GameInput = PlayerInput | { t: number; type: 'garbage'; rows: number };

export interface RemovedBubble extends CellRef {
  color: Color;
}

export type GameEvent =
  | { type: 'shot'; color: Color; path: Point[]; target: CellRef; bounces: number }
  | { type: 'cleared'; bubbles: RemovedBubble[] }
  | { type: 'dropped'; bubbles: RemovedBubble[] }
  | { type: 'attack'; rows: number }
  | { type: 'garbageQueued'; rows: number }
  | { type: 'garbageLanded'; at: number }
  | { type: 'hold' }
  | { type: 'ended'; status: GameOutcome };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}

export function createGame(
  settings: GameSettings,
  handling: HandlingSettings,
  seed: number,
): GameState {
  const state: GameState = {
    settings,
    handling,
    t: 0,
    status: 'playing',
    endedAt: null,
    board: emptyBoard(settings.rules),
    current: 0,
    hold: null,
    queue: [],
    rng: seedStreams(seed),
    aim: { angle: STRAIGHT_UP, since: 0, left: false, right: false, toggle: false },
    incoming: [],
    combo: 0,
    stats: {
      shots: 0,
      cleared: 0,
      dropped: 0,
      wallBounceClears: 0,
      perfectClears: 0,
      maxCombo: 0,
      attack: 0,
      garbageReceived: 0,
    },
  };
  prefillBoard(state.board, settings, state.rng.garbage);
  takeNextBubble(state);
  return state;
}

export function step(state: GameState, input: GameInput): StepResult {
  const { state: next, events } = advance(state, input.t);
  if (next.status !== 'playing') return { state: next, events };
  settleAim(next.aim, next.settings.rules, next.handling, input.t);

  switch (input.type) {
    case 'press':
    case 'release':
      next.aim[input.control] = input.type === 'press';
      break;
    case 'center':
      next.aim.angle = STRAIGHT_UP;
      break;
    case 'mirror':
      next.aim.angle = 2 * STRAIGHT_UP - next.aim.angle;
      break;
    case 'hold':
      swapHold(next);
      events.push({ type: 'hold' });
      break;
    case 'shoot':
      shoot(next, events);
      break;
    case 'garbage':
      receiveGarbage(next, input.rows, events);
      break;
  }
  return { state: next, events };
}

export function advance(state: GameState, t: number): StepResult {
  if (!Number.isInteger(t) || t < state.t) {
    throw new RangeError(`Game time ${t} ms comes before ${state.t} ms`);
  }
  if (state.status !== 'playing') return { state, events: [] };
  const next = cloneState(state);
  const events: GameEvent[] = [];
  next.t = t;
  landDueGarbage(next, events);
  return { state: next, events };
}

export function bubblesLeft({ settings, stats }: GameState): number | null {
  if (settings.clearTarget === null) return null;
  const counted = stats.cleared + (settings.floating === 'count' ? stats.dropped : 0);
  return Math.max(0, settings.clearTarget - counted);
}

export function previewShot(state: GameState, t: number): ShotPath {
  const angle = angleAt(state.aim, state.settings.rules, state.handling, t);
  return traceShot(state.board, state.settings.rules, angle);
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    board: { topRowSmall: state.board.topRowSmall, rows: state.board.rows.map((row) => [...row]) },
    queue: [...state.queue],
    rng: { bubbles: { ...state.rng.bubbles }, garbage: { ...state.rng.garbage } },
    aim: { ...state.aim },
    incoming: state.incoming.map((row) => ({
      ...row,
      cells: [...row.cells],
      groupSizes: [...row.groupSizes],
    })),
    stats: { ...state.stats },
  };
}

function takeNextBubble(state: GameState): void {
  const { previewSize, rules } = state.settings;
  const { colors, bagSize } = rules;
  while (state.queue.length <= previewSize) {
    let left: Color[] = [];
    for (let dealt = 0; dealt < bagSize; dealt++) {
      if (left.length === 0) left = Array.from({ length: colors }, (_, color) => color);
      state.queue.push(takeRandom(state.rng.bubbles, left));
    }
  }
  const next = state.queue.shift();
  if (next !== undefined) state.current = next;
}

function swapHold(state: GameState): void {
  const held = state.hold;
  state.hold = state.current;
  if (held === null) takeNextBubble(state);
  else state.current = held;
}

function removeBubbles(board: Board, cells: CellRef[]): RemovedBubble[] {
  return cells.map((cell) => {
    const color = cellAt(board, cell) ?? 0;
    setCell(board, cell, null);
    return { ...cell, color };
  });
}

function attackFor(table: AttackTable, extra: number, combo: number, perfect: boolean): number {
  const { byExtraBubbles: rules, perfectClear } = table;
  const rule = rules[Math.min(extra, rules.length - 1)];
  const rows = rule
    ? rule.flat + rule.perCombo * combo + rule.perHalfCombo * Math.floor(combo / 2)
    : 0;
  return perfect ? rows + perfectClear : rows;
}

function end(state: GameState, status: GameOutcome, at: number, events: GameEvent[]): void {
  state.status = status;
  state.endedAt = at;
  events.push({ type: 'ended', status });
}

function shoot(state: GameState, events: GameEvent[]): void {
  const { settings, board, stats } = state;
  const { rules } = settings;
  const path = traceShot(board, rules, state.aim.angle);
  const color = state.current;
  setCell(board, path.target, color);
  events.push({
    type: 'shot',
    color,
    path: path.points,
    target: path.target,
    bounces: path.bounces,
  });
  stats.shots++;

  const group = connectedCells(board, [path.target], (cell) => cell === color);
  const cleared = group.length >= rules.clearSize ? removeBubbles(board, group) : [];
  const dropped =
    cleared.length > 0 && settings.floating !== 'stay'
      ? removeBubbles(board, floatingCells(board))
      : [];
  if (cleared.length > 0) events.push({ type: 'cleared', bubbles: cleared });
  if (dropped.length > 0) events.push({ type: 'dropped', bubbles: dropped });
  stats.cleared += cleared.length;
  stats.dropped += dropped.length;

  if (cleared.length > 0) {
    const perfect = isBoardEmpty(board);
    const extra = cleared.length - rules.clearSize;
    const attack = attackFor(settings.attack, extra, state.combo, perfect);
    state.combo++;
    stats.maxCombo = Math.max(stats.maxCombo, state.combo);
    if (path.bounces > 0) stats.wallBounceClears++;
    if (perfect) stats.perfectClears++;
    stats.attack += attack;
    // The newest garbage goes first, so what's left still fits on the board's top row.
    const cancelled = Math.min(attack, state.incoming.length);
    state.incoming.splice(state.incoming.length - cancelled, cancelled);
    if (attack > cancelled) events.push({ type: 'attack', rows: attack - cancelled });

    if (bubblesLeft(state) === 0) {
      end(state, 'won', state.t, events);
      return;
    }
  } else {
    state.combo = 0;
    if (path.target.row >= rules.rows) {
      end(state, 'lost', state.t, events);
      return;
    }
  }

  refill(state, events);
  takeNextBubble(state);
}

function refill(state: GameState, events: GameEvent[]): void {
  const { refillRows, refillMessiness } = state.settings;
  const firstGap = state.board.rows
    .slice(0, refillRows)
    .findIndex((cells) => cells.some((cell) => cell === null));
  if (firstGap === -1) return;
  const missing = refillRows - firstGap - state.incoming.length;
  if (missing > 0) queueGarbage(state, missing, refillMessiness, events);
}

function receiveGarbage(state: GameState, rows: number, events: GameEvent[]): void {
  if (!Number.isInteger(rows) || rows < 1) {
    throw new RangeError(`Garbage comes in whole rows, not ${rows}`);
  }
  state.stats.garbageReceived += rows;
  queueGarbage(state, rows, state.settings.garbageMessiness, events);
}

function nextLanding(state: GameState): number {
  const { garbageDelay, maxGarbageAtOnce } = state.settings;
  const last = state.incoming.at(-1);
  if (last === undefined) return state.t + garbageDelay;
  const sharing = state.incoming.filter((row) => row.landsAt === last.landsAt).length;
  return sharing < maxGarbageAtOnce ? last.landsAt : last.landsAt + garbageDelay;
}

function landDueGarbage(state: GameState, events: GameEvent[]): void {
  for (;;) {
    const row = state.incoming[0];
    if (row === undefined || row.landsAt > state.t) return;
    state.incoming.shift();
    pushRow(state.board, row.cells);
    events.push({ type: 'garbageLanded', at: row.landsAt });
    if (reachesDeathRows(state.board, state.settings.rules)) {
      end(state, 'lost', row.landsAt, events);
      return;
    }
  }
}

function queueGarbage(
  state: GameState,
  rows: number,
  messiness: Messiness,
  events: GameEvent[],
): void {
  for (let added = 0; added < rows; added++) {
    const last = state.incoming.at(-1);
    const below = last
      ? rowBelowFromGarbage(last, state.settings.rules.columns)
      : rowBelowFromBoard(state.board, 0);
    state.incoming.push({
      ...generateGarbageRow(
        below,
        messiness,
        state.settings.messiness[messiness],
        state.settings.rules.colors,
        state.rng.garbage,
      ),
      landsAt: nextLanding(state),
    });
  }
  events.push({ type: 'garbageQueued', rows });
}
