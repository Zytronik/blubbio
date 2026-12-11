import { type Aim, STRAIGHT_UP, angleAt, settleAim } from './aim';
import {
  type Board,
  type CellRef,
  type Color,
  type Point,
  RAINBOW,
  cellAt,
  clearedCells,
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
import type { EditInput, GameEdit } from './edit';
import { type Rng, seedStreams, takeRandom } from './rng';
import type {
  AttackRow,
  GameSettings,
  HandlingSettings,
  Level,
  Messiness,
  ScoreTable,
} from './settings';
import { type ShotPath, traceShot } from './shot';
import type { Ms, Tenths } from './units';

export const GAME_OUTCOMES = ['won', 'lost'] as const;
export type GameOutcome = (typeof GAME_OUTCOMES)[number];

export interface GameState {
  settings: GameSettings;
  handling: HandlingSettings;
  t: number;
  status: 'playing' | GameOutcome;
  endedAt: number | null;
  board: Board;
  current: Bubble;
  hold: Bubble | null;
  held: boolean;
  queue: Bubble[];
  bags: number;
  bagBurning: Color | null;
  rng: { bubbles: Rng; garbage: Rng };
  aim: Aim;
  incoming: IncomingGarbage[];
  combo: number;
  rainbow: Tenths;
  level: number;
  levelFrom: Ms;
  pushFrom: Ms;
  stats: GameStats;
}

export interface Bubble {
  color: Color;
  burning: boolean;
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
  score: number;
  level: number;
}

export type AimControl = 'left' | 'right' | 'toggle';

export type PlayerInput =
  | { t: number; type: 'press' | 'release'; control: AimControl }
  | { t: number; type: 'center' | 'mirror' | 'shoot' | 'hold' | 'rainbow' };

export type RecordedInput = PlayerInput | EditInput;

export type GameInput =
  PlayerInput | EditInput | { t: number; type: 'garbage'; rows: number; messiness?: Messiness };

export interface RemovedBubble extends CellRef {
  color: Color;
}

export type GameEvent =
  | {
      type: 'shot';
      color: Color;
      burning: boolean;
      path: Point[];
      target: CellRef;
      bounces: number;
    }
  | { type: 'cleared'; bubbles: RemovedBubble[]; burned: boolean }
  | { type: 'dropped'; bubbles: RemovedBubble[] }
  | { type: 'attack'; rows: number; messiness: Messiness }
  | { type: 'garbageQueued'; rows: number }
  | { type: 'garbageLanded'; at: number }
  | { type: 'hold' }
  | { type: 'rainbow' }
  | { type: 'ended'; status: GameOutcome };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}

export function createGame(
  settings: GameSettings,
  handling: HandlingSettings,
  seed: number,
  rainbow = settings.rainbow?.start ?? 0,
): GameState {
  const state: GameState = {
    settings,
    handling,
    t: 0,
    status: 'playing',
    endedAt: null,
    board: emptyBoard(settings.rules),
    current: { color: 0, burning: false },
    hold: null,
    held: false,
    queue: [],
    bags: 0,
    bagBurning: null,
    rng: seedStreams(seed),
    aim: { angle: STRAIGHT_UP, since: 0, left: false, right: false, toggle: false },
    incoming: [],
    combo: 0,
    rainbow,
    level: 0,
    levelFrom: 0,
    pushFrom: 0,
    stats: {
      shots: 0,
      cleared: 0,
      dropped: 0,
      wallBounceClears: 0,
      perfectClears: 0,
      maxCombo: 0,
      attack: 0,
      garbageReceived: 0,
      score: 0,
      level: 1,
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
      if (!canHold(next)) break;
      swapHold(next);
      events.push({ type: 'hold' });
      break;
    case 'shoot':
      shoot(next, events);
      break;
    case 'rainbow':
      if (!canUseRainbow(next)) break;
      next.current = { ...next.current, color: RAINBOW };
      next.rainbow = 0;
      events.push({ type: 'rainbow' });
      break;
    case 'garbage':
      receiveGarbage(next, input.rows, input.messiness, events);
      break;
    case 'edit':
      applyEdit(next, input.edit, events);
      break;
  }
  return { state: next, events };
}

function isColor({ settings }: GameState, color: Color): boolean {
  return color === RAINBOW || (color >= 0 && color < settings.rules.colors);
}

export function editFits(state: GameState, edit: GameEdit): boolean {
  switch (edit.kind) {
    case 'cell': {
      const cells = state.board.rows[edit.row];
      const onBoard = cells !== undefined && edit.col < cells.length;
      return (
        onBoard && (edit.color === null || (edit.color !== RAINBOW && isColor(state, edit.color)))
      );
    }
    case 'current':
      return isColor(state, edit.color);
    case 'hold':
      return edit.color === null || isColor(state, edit.color);
    case 'queue':
      return (
        edit.index < state.queue.length && edit.color !== RAINBOW && isColor(state, edit.color)
      );
    case 'rainbow':
      return state.settings.rainbow !== null;
    case 'level':
      return edit.value < state.settings.levels.length;
    case 'garbage':
    case 'clearGarbage':
    case 'combo':
      return true;
  }
}

function applyEdit(state: GameState, edit: GameEdit, events: GameEvent[]): void {
  if (!editFits(state, edit)) return;
  switch (edit.kind) {
    case 'cell':
      setCell(state.board, edit, edit.color);
      removeBubbles(state.board, floatingCells(state.board));
      return;
    case 'current':
      state.current = { color: edit.color, burning: false };
      return;
    case 'hold':
      state.hold = edit.color === null ? null : { color: edit.color, burning: false };
      return;
    case 'queue':
      state.queue[edit.index] = { color: edit.color, burning: false };
      return;
    case 'garbage':
      queueGarbage(state, edit.rows, events);
      return;
    case 'clearGarbage':
      state.incoming = [];
      return;
    case 'rainbow':
      state.rainbow = Math.min(edit.value, state.settings.rainbow?.full ?? 0);
      return;
    case 'combo':
      state.combo = edit.value;
      return;
    case 'level':
      state.level = edit.value;
      state.levelFrom = state.t;
      return;
  }
}

export function advance(state: GameState, t: number): StepResult {
  if (!Number.isInteger(t) || t < state.t) {
    throw new RangeError(`Game time ${t} ms comes before ${state.t} ms`);
  }
  if (state.status !== 'playing') return { state, events: [] };
  const next = cloneState(state);
  const events: GameEvent[] = [];
  for (let due = nextDue(next, t); due !== null; due = nextDue(next, t)) {
    next.t = due.at;
    happen(next, due, events);
    if (next.status !== 'playing') break;
  }
  next.t = t;
  return { state: next, events };
}

export function currentLevel({ settings, level }: GameState): Level {
  const current = settings.levels[level];
  if (!current) throw new RangeError(`These settings have no level ${level + 1}`);
  return current;
}

export function timeLeft({ settings, endedAt }: GameState, t: number): number | null {
  if (settings.timeLimit === null) return null;
  return Math.max(0, settings.timeLimit - (endedAt ?? t));
}

export function bubblesLeft({ settings, stats }: GameState): number | null {
  if (settings.clearTarget === null) return null;
  const counted = stats.cleared + (settings.floating === 'count' ? stats.dropped : 0);
  return Math.max(0, settings.clearTarget - counted);
}

function canUseRainbow({ settings, rainbow, current }: GameState): boolean {
  return settings.rainbow !== null && rainbow >= settings.rainbow.full && current.color !== RAINBOW;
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
  while (state.queue.length <= previewSize) dealBag(state);
  const next = state.queue.shift();
  if (next === undefined) return;
  state.current = next;
  const left = state.queue.length % rules.bagSize;
  if (left === rules.bagSize - 1) {
    const bag = [next, ...state.queue.slice(0, left)];
    state.bagBurning = bag.find(({ burning }) => burning)?.color ?? null;
  }
}

function dealBag(state: GameState): void {
  const { rules, burning } = state.settings;
  const { colors, bagSize } = rules;
  const bag: Color[] = [];
  let left: Color[] = [];
  for (let dealt = 0; dealt < bagSize; dealt++) {
    if (left.length === 0) left = Array.from({ length: colors }, (_, color) => color);
    bag.push(takeRandom(state.rng.bubbles, left));
  }
  const burns = new Set<number>();
  const sinceFirst = state.bags + 1 - burning.fromBag;
  if (burning.perBag > 0 && sinceFirst >= 0 && sinceFirst % burning.everyBags === 0) {
    const places = bag.map((_, place) => place);
    for (let lit = 0; lit < Math.min(burning.perBag, bagSize); lit++) {
      burns.add(takeRandom(state.rng.bubbles, places));
    }
  }
  state.queue.push(...bag.map((color, place) => ({ color, burning: burns.has(place) })));
  state.bags++;
}

export function canHold({ settings, held, current }: GameState): boolean {
  if (settings.hold === 'off' || current.color === RAINBOW) return false;
  return settings.hold === 'infinite' || !held;
}

function swapHold(state: GameState): void {
  const held = state.hold;
  state.held = true;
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

type Due = 'limit' | 'landing' | 'level' | 'push';

function nextPushAt(state: GameState): number | null {
  const { pushEvery } = currentLevel(state);
  if (pushEvery === null || pushEvery < 1) return null;
  return Math.max(state.pushFrom + pushEvery, state.levelFrom);
}

function nextDue(state: GameState, t: number): { at: number; what: Due } | null {
  const { timeLimit, levelBy, levels } = state.settings;
  const times: [Due, number | null | undefined][] = [
    ['limit', timeLimit],
    ['landing', state.incoming[0]?.landsAt],
    ['level', levelBy === 'time' ? levels[state.level + 1]?.from : undefined],
    ['push', nextPushAt(state)],
  ];
  let due: { at: number; what: Due } | null = null;
  for (const [what, at] of times) {
    if (at === null || at === undefined || at > t) continue;
    if (due === null || at < due.at) due = { at, what };
  }
  return due;
}

function happen(
  state: GameState,
  { at, what }: { at: number; what: Due },
  events: GameEvent[],
): void {
  switch (what) {
    case 'limit':
      end(state, 'won', at, events);
      break;
    case 'landing':
      landRow(state, events);
      break;
    case 'level':
      levelUp(state, at);
      break;
    case 'push':
      state.pushFrom = at;
      queueGarbage(state, currentLevel(state).pushRows, events);
      break;
  }
}

function levelUp(state: GameState, at: number): void {
  if (currentLevel(state).pushEvery === null) state.pushFrom = at;
  state.level++;
  state.levelFrom = at;
  state.stats.level = Math.max(state.stats.level, state.level + 1);
}

function bySize<Row>(rows: Row[], extra: number): Row | undefined {
  return rows[Math.min(extra, rows.length - 1)];
}

function attackRows(row: AttackRow | undefined, combo: number, perfect: number): number {
  const rows = row ? Math.min(row.rows + Math.floor((row.perCombo * combo) / 100), row.maxRows) : 0;
  return rows + perfect;
}

interface Clear {
  extra: number;
  cleared: number;
  dropped: number;
  bounced: boolean;
  perfect: boolean;
  burned: boolean;
}

function pointsFor(table: ScoreTable, clear: Clear, combo: number, multiplier: number): number {
  const { extra, cleared, dropped, bounced, perfect, burned } = clear;
  const row = bySize(burned ? table.burningBySize : table.bySize, extra);
  const base =
    (row ? row.points + row.perCombo * combo : 0) +
    (perfect ? table.perfectClear : 0) +
    table.perBubble * cleared +
    table.perDropped * dropped +
    (bounced ? table.bounceClear : 0);
  return Math.floor((base * multiplier) / 100);
}

function end(state: GameState, status: GameOutcome, at: number, events: GameEvent[]): void {
  state.status = status;
  state.endedAt = at;
  events.push({ type: 'ended', status });
}

interface ShotClear {
  color: Color;
  path: ShotPath;
  cleared: number;
  dropped: number;
  burned: boolean;
}

function shoot(state: GameState, events: GameEvent[]): void {
  const { settings, board, stats } = state;
  const { rules } = settings;
  const path = traceShot(board, rules, state.aim.angle);
  const { color, burning } = state.current;
  setCell(board, path.target, color);
  events.push({
    type: 'shot',
    color,
    burning,
    path: path.points,
    target: path.target,
    bounces: path.bounces,
  });
  stats.shots++;

  const cleared = removeBubbles(board, clearedCells(board, path.target, color, rules.clearSize));
  const dropped =
    cleared.length > 0 && settings.floating !== 'stay'
      ? removeBubbles(board, floatingCells(board))
      : [];
  const burned = burning && path.bounces > 0 && cleared.length > 0;

  if (cleared.length > 0) events.push({ type: 'cleared', bubbles: cleared, burned });
  if (dropped.length > 0) events.push({ type: 'dropped', bubbles: dropped });
  stats.cleared += cleared.length;
  stats.dropped += dropped.length;

  if (cleared.length > 0) {
    rewardClear(
      state,
      { color, path, cleared: cleared.length, dropped: dropped.length, burned },
      events,
    );
  } else {
    missed(state, path, events);
  }
  if (state.status !== 'playing') return;

  refill(state, events);
  state.held = false;
  takeNextBubble(state);
}

function rewardClear(state: GameState, clear: ShotClear, events: GameEvent[]): void {
  const { settings, board, stats } = state;
  const { color, path, cleared, dropped, burned } = clear;
  const perfect = isBoardEmpty(board);
  const extra = cleared - settings.rules.clearSize;
  const { attack: table } = settings;
  const row = bySize(burned ? table.burningBySize : table.bySize, extra);
  const attack = Math.floor(
    (attackRows(row, state.combo, perfect ? table.perfectClear : 0) *
      currentLevel(state).attackMultiplier) /
      100,
  );
  const messiness =
    (dropped > 0 ? row?.droppedMessiness : row?.messiness) ?? currentLevel(state).messiness;
  if (settings.score) {
    stats.score += pointsFor(
      settings.score,
      { extra, cleared, dropped, bounced: path.bounces > 0, perfect, burned },
      state.combo,
      currentLevel(state).scoreMultiplier,
    );
  }
  state.combo++;
  stats.maxCombo = Math.max(stats.maxCombo, state.combo);
  if (settings.rainbow) {
    const { byExtraBubbles, byCombo, fromRainbow } = settings.rainbow;
    const gain = upTo(byExtraBubbles, extra) + upTo(byCombo, state.combo);
    fillRainbow(state, color === RAINBOW ? Math.floor((gain * fromRainbow) / 100) : gain);
  }
  if (path.bounces > 0) stats.wallBounceClears++;
  if (perfect) stats.perfectClears++;
  stats.attack += attack;
  const cancelled = Math.min(attack, state.incoming.length);
  state.incoming.splice(state.incoming.length - cancelled, cancelled);
  if (attack > cancelled) events.push({ type: 'attack', rows: attack - cancelled, messiness });

  if (bubblesLeft(state) === 0) {
    end(state, 'won', state.t, events);
    return;
  }
  if (perfect && settings.perfectClearRows > 0) {
    queueGarbage(state, settings.perfectClearRows, events);
  }
  if (settings.levelBy === 'cleared') {
    const counted = stats.cleared + stats.dropped;
    while ((settings.levels[state.level + 1]?.from ?? Infinity) <= counted) {
      levelUp(state, state.t);
    }
  }
}

function missed(state: GameState, path: ShotPath, events: GameEvent[]): void {
  state.combo = 0;
  fillRainbow(state, state.settings.rainbow?.perMiss ?? 0);
  if (path.target.row >= state.settings.rules.rows) end(state, 'lost', state.t, events);
}

function upTo(list: number[], index: number): number {
  return list[Math.min(index, list.length - 1)] ?? 0;
}

function fillRainbow(state: GameState, tenths: number): void {
  const full = state.settings.rainbow?.full ?? 0;
  state.rainbow = Math.min(full, state.rainbow + tenths);
}

function refill(state: GameState, events: GameEvent[]): void {
  const { refillRows } = state.settings;
  const firstGap = state.board.rows
    .slice(0, refillRows)
    .findIndex((cells) => cells.some((cell) => cell === null));
  if (firstGap === -1) return;
  const missing = refillRows - firstGap - state.incoming.length;
  if (missing > 0) queueGarbage(state, missing, events);
}

function receiveGarbage(
  state: GameState,
  rows: number,
  messiness: Messiness | undefined,
  events: GameEvent[],
): void {
  if (!Number.isInteger(rows) || rows < 1) {
    throw new RangeError(`Garbage comes in whole rows, not ${rows}`);
  }
  state.stats.garbageReceived += rows;
  queueGarbage(state, rows, events, messiness);
}

function nextLanding(state: GameState): number {
  const { maxGarbageAtOnce } = state.settings;
  const { garbageDelay } = currentLevel(state);
  const last = state.incoming.at(-1);
  if (last === undefined) return state.t + garbageDelay;
  const sharing = state.incoming.filter((row) => row.landsAt === last.landsAt).length;
  return sharing < maxGarbageAtOnce ? last.landsAt : last.landsAt + garbageDelay;
}

function landRow(state: GameState, events: GameEvent[]): void {
  const row = state.incoming.shift();
  if (row === undefined) return;
  pushRow(state.board, row.cells);
  events.push({ type: 'garbageLanded', at: row.landsAt });
  if (reachesDeathRows(state.board, state.settings.rules)) end(state, 'lost', row.landsAt, events);
}

function queueGarbage(
  state: GameState,
  rows: number,
  events: GameEvent[],
  messiness: Messiness = currentLevel(state).messiness,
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
