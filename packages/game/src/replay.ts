import { type GameInput, type GameState, createGame, step } from './game';
import type { GameSettings, HandlingSettings } from './settings';

export const GAME_RULES_VERSION = 1;

export interface Replay {
  rulesVersion: number;
  settings: GameSettings;
  handling: HandlingSettings;
  seed: number;
  inputs: GameInput[];
  duration: number;
}

export function checkRulesVersion(replay: Replay): void {
  if (replay.rulesVersion !== GAME_RULES_VERSION) {
    throw new RangeError(
      `This replay needs rules version ${replay.rulesVersion}, not ${GAME_RULES_VERSION}`,
    );
  }
}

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
