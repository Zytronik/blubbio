import {
  MAX_SEED,
  MOD_IDS,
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
import { isOneOf, isRecord, isWholeIn } from './guards';
import type { MatchEnd, MatchSnapshot, MatchStart, MatchTick } from './match';
import { handlingError } from './settings';

// Admins watch solo games and room matches live. Both are deterministic: the seed, the handling
// and the inputs are enough to play them again.

// A solo game's start, reported by the player's tab; again on a restart. `settingsId` is the
// `ModeSettings` it plays, before the options the player picked.
export interface SoloStart extends SoloOptions {
  mode: SoloMode;
  settingsId: number;
  seed: number;
  handling: HandlingSettings;
}

// The inputs since the last report, and the game time they're complete up to: a watcher can play
// up to `t` knowing no earlier input is missing.
export interface SoloProgress {
  t: number;
  inputs: PlayerInput[];
}

// `settings`: with the options applied, as the game plays them
export interface LiveSolo extends RunningGame, SoloStart, SoloProgress {
  settings: GameSettings;
}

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

// Admins watch every game; players watch their friends' solo games (and join their rooms).
export function canWatch(user: Pick<SessionUser, 'role'>, isFriend = false): boolean {
  return isAdmin(user) || isFriend;
}

export function parseSoloStart(value: unknown): SoloStart | null {
  if (!isRecord(value)) return null;
  const { mode, settingsId, mods, headStart, seed, handling } = value;
  const validSeed = isWholeIn(seed, { min: 0, max: MAX_SEED });
  const validId = isWholeIn(settingsId, { min: 1, max: Number.MAX_SAFE_INTEGER });
  const validMods = Array.isArray(mods) && mods.every((mod) => isOneOf(MOD_IDS, mod));
  const validStart = isWholeIn(headStart, { min: 0, max: MAX_SOLO_DURATION_MS });
  const valid = isOneOf(SOLO_MODES, mode) && validId && validSeed && validMods && validStart;
  if (!valid || handlingError(handling) !== null) return null;
  return { mode, settingsId, mods, headStart, seed, handling: handling as HandlingSettings };
}

export function parseSoloProgress(value: unknown): SoloProgress | null {
  if (!isRecord(value)) return null;
  const { t } = value;
  const inputs = parseInputs(value['inputs'], MAX_GAME_INPUTS);
  if (!isWholeIn(t, { min: 0, max: Number.MAX_SAFE_INTEGER }) || inputs === null) return null;
  return inputs.every((input) => input.t <= t) ? { t, inputs } : null;
}
