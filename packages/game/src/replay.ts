import { type GameInput, type GameState, createGame, step } from './game';
import type { GameSettings, HandlingSettings } from './settings';

/**
 * Raise whenever a change to the engine could play the same inputs differently: replays from
 * other versions can't be played back.
 */
export const GAME_RULES_VERSION = 1;

/** Everything needed to play a game again, exactly */
export interface Replay {
  rulesVersion: number;
  settings: GameSettings;
  handling: HandlingSettings;
  seed: number;
  inputs: GameInput[];
  /** Game time the recording stops: when the game ended or the player left */
  duration: number;
}

/** Throws for a replay recorded under other rules: it would play out differently. */
export function checkRulesVersion(replay: Replay): void {
  if (replay.rulesVersion !== GAME_RULES_VERSION) {
    throw new RangeError(
      `This replay needs rules version ${replay.rulesVersion}, not ${GAME_RULES_VERSION}`,
    );
  }
}

/**
 * The state at the start and after every input: index `n` is the game after `n` inputs, so
 * jumping anywhere or stepping backwards is a lookup. The game at any time in between is
 * `advance(state, t)` from the last state before it.
 */
export function replayStates(replay: Replay): GameState[] {
  checkRulesVersion(replay);
  const states = [createGame(replay.settings, replay.handling, replay.seed)];
  for (const input of replay.inputs) {
    const last = states[states.length - 1];
    if (last === undefined) break;
    states.push(step(last, input).state);
  }
  return states;
}
