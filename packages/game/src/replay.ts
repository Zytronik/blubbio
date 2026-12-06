import { type GameInput, type GameState, createGame, step } from './game';
import type { GameSettings, HandlingSettings } from './settings';

export const GAME_RULES_VERSION = 3;

export interface Replay<Input extends GameInput = GameInput> {
  rulesVersion: number;
  settings: GameSettings;
  handling: HandlingSettings;
  seed: number;
  inputs: Input[];
  duration: number;
  // The rainbow meter at the start, when a round carried some in; else the settings' start
  rainbow?: number;
}

export function checkRulesVersion({ rulesVersion }: { rulesVersion: number }): void {
  if (rulesVersion !== GAME_RULES_VERSION) {
    throw new RangeError(
      `This replay needs rules version ${rulesVersion}, not ${GAME_RULES_VERSION}`,
    );
  }
}

export function replayStates(replay: Replay): GameState[] {
  checkRulesVersion(replay);
  const states = [createGame(replay.settings, replay.handling, replay.seed, replay.rainbow)];
  for (const input of replay.inputs) {
    const last = states[states.length - 1];
    if (last === undefined) break;
    states.push(step(last, input).state);
  }
  return states;
}
