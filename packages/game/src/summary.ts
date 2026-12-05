import {
  type GameEvent,
  type GameState,
  type GameStats,
  type PlayerInput,
  advance,
  createGame,
  step,
} from './game';
import { type MatchReplay, createMatch, matchResult, stepMatch } from './match';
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

// The events of one input: a clear follows the shot that made it.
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
  // A game with a time limit ends when it runs out, after the last input.
  state = advance(state, Math.max(state.t, replay.duration)).state;
  return summarize(state, state.endedAt ?? replay.duration, counts);
}

export function summarizeMatch(replay: MatchReplay): GameSummary[] {
  checkRulesVersion(replay);
  let match = createMatch(replay.settings, replay.handlings, replay.seed);
  const counts = replay.handlings.map(emptyShotCounts);
  for (const input of replay.inputs) {
    const result = stepMatch(match, input);
    match = result.state;
    result.events.forEach((events, seat) => {
      const seatCounts = counts[seat];
      if (seatCounts) countShots(seatCounts, events);
    });
  }
  const end = matchResult(match)?.endedAt ?? replay.duration;
  return match.boards.map((board, seat) =>
    summarize(board, board.endedAt ?? end, counts[seat] ?? emptyShotCounts()),
  );
}

function addCounts(a: ClearCounts, b: ClearCounts): ClearCounts {
  return {
    three: a.three + b.three,
    four: a.four + b.four,
    fiveOrMore: a.fiveOrMore + b.fiveOrMore,
  };
}

// Several games as one, such as a match's rounds; `duration` is theirs together.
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

const AIM_CONTROLS = new Set(['left', 'right', 'toggle']);
const BUTTONS = new Set(['center', 'mirror', 'shoot', 'hold', 'rainbow']);

export function isPlayerInput(value: unknown): value is PlayerInput {
  if (typeof value !== 'object' || value === null) return false;
  const input = value as Record<string, unknown>;
  const { t, type } = input;
  if (typeof t !== 'number' || !Number.isInteger(t) || t < 0) return false;
  if (type === 'press' || type === 'release') {
    return typeof input['control'] === 'string' && AIM_CONTROLS.has(input['control']);
  }
  return typeof type === 'string' && BUTTONS.has(type);
}

export function parseInputs(value: unknown, max: number): PlayerInput[] | null {
  if (!Array.isArray(value) || value.length > max) return null;
  let last = 0;
  for (const input of value as unknown[]) {
    if (!isPlayerInput(input) || input.t < last) return null;
    last = input.t;
  }
  return value as PlayerInput[];
}
