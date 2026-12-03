import type {
  GameSettings,
  HandlingSettings,
  MatchResult,
  PlayerInput,
  SeatedInput,
} from '@blubbio/game';

// How late an input may reach the server and still count at its own time. Each player's follows
// how late their inputs arrive, within these bounds; it must stay below the versus garbageDelay.
export const INPUT_GRACE_MS = { min: 100, max: 500 } as const;
const GRACE_MARGIN_MS = 50;
export const GRACE_SAMPLES = 20;
// Clocks only agree within the error of measuring them.
export const CLOCK_ERROR_MS = 100;
export const MATCH_TICK_MS = 100;
// From the start message to "Go!": time to sync clocks and set up the boards.
export const MATCH_LEAD_MS = 3000;

export interface MatchStart {
  rulesVersion: number;
  settings: GameSettings;
  seed: number;
  // By seat
  playerIds: string[];
  handlings: HandlingSettings[];
  // Server clock
  startsAt: number;
}

export interface MatchSnapshot {
  start: MatchStart;
  inputs: SeatedInput[];
}

// Every input before t is played; the hash is of the match at t.
export interface MatchTick {
  t: number;
  hash: number;
  graces: number[];
}

export interface MatchEnd {
  result: MatchResult;
}

// The input's time as the server took it, or null when it was refused.
export type InputAck = (t: number | null) => void;

export interface MatchClientEvents {
  'clock:sync': (ack: (serverTime: number) => void) => void;
  'match:input': (input: PlayerInput, ack: InputAck) => void;
  'match:sync': (ack: (snapshot: MatchSnapshot | null) => void) => void;
}

export interface MatchServerEvents {
  'match:start': (start: MatchStart) => void;
  'match:input': (input: SeatedInput) => void;
  'match:tick': (tick: MatchTick) => void;
  'match:end': (end: MatchEnd) => void;
}

// The 90th percentile of how late the inputs arrived, plus a margin.
export function inputGrace(lateness: number[]): number {
  const sorted = lateness.toSorted((a, b) => a - b);
  const late = sorted[Math.ceil(sorted.length * 0.9) - 1] ?? INPUT_GRACE_MS.max;
  return Math.min(INPUT_GRACE_MS.max, Math.max(INPUT_GRACE_MS.min, late + GRACE_MARGIN_MS));
}
