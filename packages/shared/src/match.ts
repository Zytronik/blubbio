import {
  type GameSettings,
  type HandlingSettings,
  type MatchReplay,
  type PlayerInput,
  type SeatedInput,
  decodeInputs,
  encodeInputs,
} from '@blubbio/game';
import { MAX_GAME_INPUTS } from './games';
import type { Ms, Tenths } from '@blubbio/game';
import type { BySeat } from './units';

export const INPUT_GRACE_MS = { min: 100, max: 500 } as const;
const GRACE_MARGIN_MS = 50;
export const GRACE_SAMPLES = 20;
export const CLOCK_ERROR_MS = 100;
export const MATCH_TICK_MS = 100;
export const MATCH_LEAD_MS = 3000;

export interface MatchStart {
  rulesVersion: number;
  settings: GameSettings;
  seed: number;
  playerIds: BySeat<string>;
  handlings: HandlingSettings[];
  startsAt: Ms;
  rainbows?: BySeat<Tenths>;
}

export interface MatchSnapshot {
  start: MatchStart;
  inputs: SeatedInput[];
}

export interface MatchTick {
  t: number;
  hash: number;
  graces: number[];
}

export type MatchEndReason = 'knockout' | 'left' | 'host';

export interface MatchRecord {
  duration: number;
  inputs: string[];
}

export interface MatchEnd {
  winner: number | null;
  reason: MatchEndReason;
  record: MatchRecord;
}

export function recordMatch(replay: MatchReplay): MatchRecord {
  return {
    duration: replay.duration,
    inputs: replay.handlings.map((_, seat) =>
      encodeInputs(replay.inputs.filter((input) => input.seat === seat).map(({ input }) => input)),
    ),
  };
}

export function replayRecord(start: MatchStart, record: MatchRecord): MatchReplay {
  const inputs = record.inputs
    .flatMap((text, seat) =>
      (decodeInputs(text, MAX_GAME_INPUTS) ?? [])
        .filter((input): input is PlayerInput => input.type !== 'garbage')
        .map((input) => ({ seat, input })),
    )
    .toSorted((a, b) => a.input.t - b.input.t || a.seat - b.seat);
  const { rulesVersion, settings, handlings, seed, rainbows } = start;
  return { rulesVersion, settings, handlings, seed, inputs, duration: record.duration, rainbows };
}

export type InputResult = { ok: true; t: number } | { ok: false };

export type MatchSyncResult = { ok: true; snapshot: MatchSnapshot } | { ok: false };

export interface MatchClientEvents {
  'clock:sync': (ack: (serverTime: number) => void) => void;
  'match:input': (input: PlayerInput, ack: (result: InputResult) => void) => void;
  'match:sync': (ack: (result: MatchSyncResult) => void) => void;
}

export interface MatchServerEvents {
  'match:start': (start: MatchStart) => void;
  'match:input': (input: SeatedInput) => void;
  'match:tick': (tick: MatchTick) => void;
  'match:end': (end: MatchEnd) => void;
}

export function inputGrace(lateness: number[]): number {
  const sorted = lateness.toSorted((a, b) => a - b);
  const late = sorted[Math.ceil(sorted.length * 0.9) - 1] ?? INPUT_GRACE_MS.max;
  return Math.min(INPUT_GRACE_MS.max, Math.max(INPUT_GRACE_MS.min, late + GRACE_MARGIN_MS));
}
