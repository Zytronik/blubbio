import {
  type HandlingSettings,
  type PlayerInput,
  type SeatedInput,
  parseInputs,
} from '@blubbio/game';
import type { RunningGame } from './admin';
import type { SessionUser } from './auth';
import { MAX_GAME_INPUTS, SOLO_MODES, type SoloMode } from './games';
import { isOneOf, isRecord } from './guards';
import type { MatchEnd, MatchSnapshot, MatchStart, MatchTick } from './match';
import { handlingError } from './settings';

// Admins watch solo games and room matches live. Both are deterministic: the seed, the handling
// and the inputs are enough to play them again.

// A solo game's start, reported by the player's tab; again on a restart.
export interface SoloStart {
  mode: SoloMode;
  seed: number;
  handling: HandlingSettings;
}

// The inputs since the last report, and the game time they're complete up to: a watcher can play
// up to `t` knowing no earlier input is missing.
export interface SoloProgress {
  t: number;
  inputs: PlayerInput[];
}

export interface LiveSolo extends RunningGame, SoloStart, SoloProgress {}

export type WatchSoloResult = { ok: true; game: LiveSolo } | { ok: false; error: string };

export type WatchMatchResult =
  | { ok: true; snapshot: MatchSnapshot; usernames: string[] }
  | { ok: false; error: string };

export interface WatchClientEvents {
  'solo:start': (start: SoloStart) => void;
  'solo:progress': (progress: SoloProgress) => void;
  'solo:end': () => void;
  'watch:solo': (playerId: string, ack: (result: WatchSoloResult) => void) => void;
  'watch:match': (roomId: string, ack: (result: WatchMatchResult) => void) => void;
  'watch:stop': () => void;
}

// To watchers only, so a player's own match never hears another room's.
export interface WatchServerEvents {
  'watched:solo': (game: LiveSolo) => void;
  'watched:progress': (progress: SoloProgress) => void;
  'watched:soloEnd': () => void;
  'watched:match': (start: MatchStart, usernames: string[]) => void;
  'watched:input': (input: SeatedInput) => void;
  'watched:tick': (tick: MatchTick) => void;
  'watched:matchEnd': (end: MatchEnd) => void;
}

export function canWatch({ role }: Pick<SessionUser, 'role'>): boolean {
  return role === 'admin';
}

export function parseSoloStart(value: unknown): SoloStart | null {
  if (!isRecord(value)) return null;
  const { mode, seed, handling } = value;
  const validSeed =
    typeof seed === 'number' && Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32;
  if (!isOneOf(SOLO_MODES, mode) || !validSeed || handlingError(handling) !== null) return null;
  return { mode, seed, handling: handling as HandlingSettings };
}

export function parseSoloProgress(value: unknown): SoloProgress | null {
  if (!isRecord(value)) return null;
  const { t } = value;
  const inputs = parseInputs(value['inputs'], MAX_GAME_INPUTS);
  if (typeof t !== 'number' || !Number.isInteger(t) || t < 0 || inputs === null) return null;
  return inputs.every((input) => input.t <= t) ? { t, inputs } : null;
}
