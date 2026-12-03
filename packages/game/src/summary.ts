import { type GameInput, type GameState, type GameStats, createGame, step } from './game';
import { type Replay, checkRulesVersion } from './replay';

/** Clears of 3, of 4 and of 5 or more bubbles */
export interface ClearCounts {
  three: number;
  four: number;
  fiveOrMore: number;
}

/** Every stat of a game, the same in every mode: the engine's own and what the replay adds */
export interface PlayStats extends GameStats {
  /** Two decimals */
  shotsPerSecond: number;
  /** Every bounce off a wall, of every shot */
  wallBounces: number;
  /** Most bubbles cleared by one shot */
  largestClear: number;
  clears: ClearCounts;
  /** The same, for clears after a wall bounce */
  bounceClears: ClearCounts;
}

export interface GameSummary {
  /** `playing` when the player left before the game ended */
  status: GameState['status'];
  /** Ms from the countdown's end to the game's: a won sprint's time */
  duration: number;
  stats: PlayStats;
}

function twoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

function emptyCounts(): ClearCounts {
  return { three: 0, four: 0, fiveOrMore: 0 };
}

function countClear(counts: ClearCounts, size: number): void {
  if (size >= 5) counts.fiveOrMore++;
  else if (size === 4) counts.four++;
  else if (size === 3) counts.three++;
}

/**
 * Plays a replay and adds up its stats. The browser and the API both call it, so a submitted game
 * is counted from its inputs, never from numbers the browser claims.
 */
export function summarizeReplay(replay: Replay): GameSummary {
  checkRulesVersion(replay);
  let state = createGame(replay.settings, replay.handling, replay.seed);
  let wallBounces = 0;
  let largestClear = 0;
  const clears = emptyCounts();
  const bounceClears = emptyCounts();

  for (const input of replay.inputs) {
    const result = step(state, input);
    state = result.state;
    let bounces = 0;
    for (const event of result.events) {
      if (event.type === 'shot') {
        bounces = event.bounces;
        wallBounces += bounces;
      } else if (event.type === 'cleared') {
        const size = event.bubbles.length;
        largestClear = Math.max(largestClear, size);
        countClear(bounces > 0 ? bounceClears : clears, size);
      }
    }
  }

  const duration = state.endedAt ?? replay.duration;
  return {
    status: state.status,
    duration,
    stats: {
      ...state.stats,
      shotsPerSecond: duration > 0 ? twoDecimals((state.stats.shots * 1000) / duration) : 0,
      wallBounces,
      largestClear,
      clears,
      bounceClears,
    },
  };
}

const AIM_CONTROLS = new Set(['left', 'right', 'toggle']);
const BUTTONS = new Set(['center', 'mirror', 'shoot', 'hold']);

function isInput(value: unknown): value is GameInput {
  if (typeof value !== 'object' || value === null) return false;
  const input = value as Record<string, unknown>;
  const { t, type } = input;
  if (typeof t !== 'number' || !Number.isInteger(t) || t < 0) return false;
  if (type === 'press' || type === 'release') {
    return typeof input['control'] === 'string' && AIM_CONTROLS.has(input['control']);
  }
  if (type === 'garbage') {
    return (
      typeof input['rows'] === 'number' && Number.isInteger(input['rows']) && input['rows'] > 0
    );
  }
  return typeof type === 'string' && BUTTONS.has(type);
}

/**
 * Inputs from outside, such as a submitted game: `null` unless every one is well-formed and they
 * come in order of time, at most `max` of them.
 */
export function parseInputs(value: unknown, max: number): GameInput[] | null {
  if (!Array.isArray(value) || value.length > max) return null;
  let last = 0;
  for (const input of value as unknown[]) {
    if (!isInput(input) || input.t < last) return null;
    last = input.t;
  }
  return value as GameInput[];
}
