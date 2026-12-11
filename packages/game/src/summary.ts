import { parseEditInput } from './edit';
import type { Parsed } from './parsed';
import {
  type GameEvent,
  type GameState,
  type GameStats,
  type PlayerInput,
  type RecordedInput,
  advance,
  createGame,
  step,
} from './game';
import { type Replay, checkRulesVersion } from './replay';

export interface ClearCounts {
  three: number;
  four: number;
  fiveOrMore: number;
}

export interface PlayStats extends GameStats {
  shotsPerSecond: number;
  wallBounces: number;
  largestClear: number;
  clears: ClearCounts;
  bounceClears: ClearCounts;
}

export interface GameSummary {
  status: GameState['status'];
  duration: number;
  stats: PlayStats;
}

export type ShotCounts = Pick<
  PlayStats,
  'wallBounces' | 'largestClear' | 'clears' | 'bounceClears'
>;

function twoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function shotsPerSecond(shots: number, duration: number): number {
  return duration > 0 ? twoDecimals((shots * 1000) / duration) : 0;
}

function emptyCounts(): ClearCounts {
  return { three: 0, four: 0, fiveOrMore: 0 };
}

export function emptyShotCounts(): ShotCounts {
  return { wallBounces: 0, largestClear: 0, clears: emptyCounts(), bounceClears: emptyCounts() };
}

function countClear(counts: ClearCounts, size: number): void {
  if (size >= 5) counts.fiveOrMore++;
  else if (size === 4) counts.four++;
  else if (size === 3) counts.three++;
}

export function countShots(counts: ShotCounts, events: GameEvent[]): void {
  let bounces = 0;
  for (const event of events) {
    if (event.type === 'shot') {
      bounces = event.bounces;
      counts.wallBounces += bounces;
    } else if (event.type === 'cleared') {
      const size = event.bubbles.length;
      counts.largestClear = Math.max(counts.largestClear, size);
      countClear(bounces > 0 ? counts.bounceClears : counts.clears, size);
    }
  }
}

function summarize(state: GameState, duration: number, counts: ShotCounts): GameSummary {
  return {
    status: state.status,
    duration,
    stats: {
      ...state.stats,
      shotsPerSecond: shotsPerSecond(state.stats.shots, duration),
      ...counts,
    },
  };
}

export function summarizeReplay(replay: Replay): GameSummary {
  checkRulesVersion(replay);
  let state = createGame(replay.settings, replay.handling, replay.seed, replay.rainbow);
  const counts = emptyShotCounts();
  for (const input of replay.inputs) {
    const result = step(state, input);
    state = result.state;
    countShots(counts, result.events);
  }
  state = advance(state, Math.max(state.t, replay.duration)).state;
  return summarize(state, state.endedAt ?? replay.duration, counts);
}

export function addCounts(a: ClearCounts, b: ClearCounts): ClearCounts {
  return {
    three: a.three + b.three,
    four: a.four + b.four,
    fiveOrMore: a.fiveOrMore + b.fiveOrMore,
  };
}

export function combineStats(games: PlayStats[], duration: number): PlayStats {
  const total = games.reduce<PlayStats>(
    (sum, stats) => ({
      shots: sum.shots + stats.shots,
      cleared: sum.cleared + stats.cleared,
      dropped: sum.dropped + stats.dropped,
      wallBounceClears: sum.wallBounceClears + stats.wallBounceClears,
      perfectClears: sum.perfectClears + stats.perfectClears,
      maxCombo: Math.max(sum.maxCombo, stats.maxCombo),
      attack: sum.attack + stats.attack,
      garbageReceived: sum.garbageReceived + stats.garbageReceived,
      score: sum.score + stats.score,
      level: Math.max(sum.level, stats.level),
      shotsPerSecond: 0,
      wallBounces: sum.wallBounces + stats.wallBounces,
      largestClear: Math.max(sum.largestClear, stats.largestClear),
      clears: addCounts(sum.clears, stats.clears),
      bounceClears: addCounts(sum.bounceClears, stats.bounceClears),
    }),
    {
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
      shotsPerSecond: 0,
      ...emptyShotCounts(),
    },
  );
  return { ...total, shotsPerSecond: shotsPerSecond(total.shots, duration) };
}

const AIM_CONTROLS = ['left', 'right', 'toggle'] as const;
const BUTTONS = ['center', 'mirror', 'shoot', 'hold', 'rainbow'] as const;

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return options.some((option) => option === value);
}

const NOT_AN_INPUT = "An input is a time and one of the player's own actions.";

export function parsePlayerInput(value: unknown): Parsed<PlayerInput> {
  const fail: Parsed<PlayerInput> = { ok: false, error: NOT_AN_INPUT };
  if (typeof value !== 'object' || value === null) return fail;
  const t: unknown = Reflect.get(value, 't');
  const type: unknown = Reflect.get(value, 'type');
  if (typeof t !== 'number' || !Number.isInteger(t) || t < 0) return fail;
  if (type === 'press' || type === 'release') {
    const control: unknown = Reflect.get(value, 'control');
    return isOneOf(AIM_CONTROLS, control) ? { ok: true, value: { t, type, control } } : fail;
  }
  return isOneOf(BUTTONS, type) ? { ok: true, value: { t, type } } : fail;
}

function parseRecordedInput(value: unknown): Parsed<RecordedInput> {
  const isEdit =
    typeof value === 'object' && value !== null && Reflect.get(value, 'type') === 'edit';
  return isEdit ? parseEditInput(value) : parsePlayerInput(value);
}

export function parseInputs(value: unknown, max: number): Parsed<RecordedInput[]> {
  if (!Array.isArray(value) || value.length > max) {
    return { ok: false, error: `Inputs are a list of up to ${max}.` };
  }
  const entries: unknown[] = value;
  const inputs: RecordedInput[] = [];
  for (const entry of entries) {
    const input = parseRecordedInput(entry);
    if (!input.ok) return input;
    if (input.value.t < (inputs.at(-1)?.t ?? 0)) {
      return { ok: false, error: 'Inputs come in order of time.' };
    }
    inputs.push(input.value);
  }
  return { ok: true, value: inputs };
}
