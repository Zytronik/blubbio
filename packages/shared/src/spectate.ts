import { type GameInput, type HandlingSettings, parseInputs } from '@blubbio/game';
import type { RunningGame } from './admin';
import type { SessionUser } from './auth';
import { GAME_MODES, MAX_GAME_INPUTS, type GameMode } from './games';
import { isOneOf, isRecord } from './guards';
import { handlingError } from './settings';

// Everything a spectator needs to play the game again: the engine is deterministic.
export interface LiveGameStart {
  mode: GameMode;
  seed: number;
  handling: HandlingSettings;
}

// The player's inputs since the last report, and how far the game is: a spectator can play up to
// `t` knowing no earlier input is missing.
export interface LiveGameProgress {
  t: number;
  inputs: GameInput[];
}

export interface LiveGame extends RunningGame, LiveGameStart, LiveGameProgress {}

export type SpectateResult = { ok: true; game: LiveGame } | { ok: false; error: string };

// Admins only for now.
export function canSpectate({ role }: Pick<SessionUser, 'role'>): boolean {
  return role === 'admin';
}

export function parseLiveGameStart(value: unknown): LiveGameStart | null {
  if (!isRecord(value)) return null;
  const { mode, seed, handling } = value;
  const validSeed =
    typeof seed === 'number' && Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32;
  if (!isOneOf(GAME_MODES, mode) || !validSeed || handlingError(handling) !== null) return null;
  return { mode, seed, handling: handling as HandlingSettings };
}

export function parseLiveGameProgress(value: unknown): LiveGameProgress | null {
  if (!isRecord(value)) return null;
  const { t } = value;
  const inputs = parseInputs(value['inputs'], MAX_GAME_INPUTS);
  if (typeof t !== 'number' || !Number.isInteger(t) || t < 0 || inputs === null) return null;
  if (inputs.some((input) => input.t > t)) return null;
  return { t, inputs };
}
