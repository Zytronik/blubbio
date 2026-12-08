import {
  MAX_SEED,
  type GameSettings,
  type HandlingSettings,
  type PlayerInput,
  type SeatedInput,
  type SoloOptions,
  parseInputs,
} from '@blubbio/game';
import type { RunningGame } from './admin';
import { isAdmin, type SessionUser } from './auth';
import { MAX_GAME_INPUTS, MAX_SOLO_DURATION_MS, SOLO_MODES, type SoloMode } from './games';
import { type Parsed, isOneOf, isRecord, isWholeIn } from './guards';
import type { MatchEnd, MatchSnapshot, MatchStart, MatchTick } from './match';
import { parseHandling } from './settings';

export interface SoloStart extends SoloOptions {
  mode: SoloMode;
  settingsId: number;
  seed: number;
  handling: HandlingSettings;
}

export interface SoloProgress {
  t: number;
  inputs: PlayerInput[];
}

export interface LiveSolo extends RunningGame, SoloStart, SoloProgress {
  settings: GameSettings;
}

export type WatchSoloResult = { ok: true; game: LiveSolo } | { ok: false; error: string };

export type WatchMatchResult =
  { ok: true; snapshot: MatchSnapshot; usernames: string[] } | { ok: false; error: string };

export interface WatchClientEvents {
  'solo:start': (start: SoloStart) => void;
  'solo:progress': (progress: SoloProgress) => void;
  'solo:end': () => void;
  'watch:solo': (playerId: string, ack: (result: WatchSoloResult) => void) => void;
  'watch:match': (roomId: string, ack: (result: WatchMatchResult) => void) => void;
  'watch:stop': () => void;
}

export interface WatchServerEvents {
  'watched:solo': (game: LiveSolo) => void;
  'watched:progress': (progress: SoloProgress) => void;
  'watched:soloEnd': () => void;
  'watched:match': (start: MatchStart, usernames: string[]) => void;
  'watched:input': (input: SeatedInput) => void;
  'watched:tick': (tick: MatchTick) => void;
  'watched:matchEnd': (end: MatchEnd) => void;
}

export function canWatch(user: Pick<SessionUser, 'role'>, isFriend = false): boolean {
  return isAdmin(user) || isFriend;
}

export function parseSoloStart(value: unknown): Parsed<SoloStart> {
  if (!isRecord(value)) return { ok: false, error: 'A solo start is an object.' };
  const { mode, settingsId, headStart, seed } = value;
  const handling = parseHandling(value['handling']);
  if (!handling.ok) return handling;
  const validSeed = isWholeIn(seed, { min: 0, max: MAX_SEED });
  const validId = isWholeIn(settingsId, { min: 1, max: Number.MAX_SAFE_INTEGER });
  const validStart = isWholeIn(headStart, { min: 0, max: MAX_SOLO_DURATION_MS });
  if (!isOneOf(SOLO_MODES, mode) || !validId || !validSeed || !validStart) {
    return {
      ok: false,
      error: 'A solo start names a solo mode, its settings, a seed and a head start.',
    };
  }
  return { ok: true, value: { mode, settingsId, headStart, seed, handling: handling.value } };
}

export function parseSoloProgress(value: unknown): Parsed<SoloProgress> {
  if (!isRecord(value)) return { ok: false, error: 'Solo progress is an object.' };
  const { t } = value;
  if (!isWholeIn(t, { min: 0, max: Number.MAX_SAFE_INTEGER })) {
    return { ok: false, error: 'Solo progress has the game time it is complete up to.' };
  }
  const inputs = parseInputs(value['inputs'], MAX_GAME_INPUTS);
  if (!inputs.ok) return inputs;
  return inputs.value.every((input) => input.t <= t)
    ? { ok: true, value: { t, inputs: inputs.value } }
    : { ok: false, error: 'Solo progress has no inputs after its time.' };
}
