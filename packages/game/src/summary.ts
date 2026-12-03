import { type GameInput, type GameState, type GameStats, createGame, step } from './game';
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

function twoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function shotsPerSecond(shots: number, duration: number): number {
  return duration > 0 ? twoDecimals((shots * 1000) / duration) : 0;
}

function emptyCounts(): ClearCounts {
  return { three: 0, four: 0, fiveOrMore: 0 };
}

function countClear(counts: ClearCounts, size: number): void {
  if (size >= 5) counts.fiveOrMore++;
  else if (size === 4) counts.four++;
  else if (size === 3) counts.three++;
}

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
      shotsPerSecond: shotsPerSecond(state.stats.shots, duration),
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

export function parseInputs(value: unknown, max: number): GameInput[] | null {
  if (!Array.isArray(value) || value.length > max) return null;
  let last = 0;
  for (const input of value as unknown[]) {
    if (!isInput(input) || input.t < last) return null;
    last = input.t;
  }
  return value as GameInput[];
}
