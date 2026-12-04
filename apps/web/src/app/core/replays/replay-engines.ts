import {
  GAME_RULES_VERSION,
  createPlayback,
  playForward,
  playbackAt,
  statsAt,
} from '@blubbio/game';
import { BoardRenderer } from '@blubbio/visuals';
import { FROZEN_ENGINES } from '../../../replay-engines';

// What watching a replay needs from the engine and renderer of the rules it was played under.
export interface ReplayEngine {
  createPlayback: typeof createPlayback;
  playbackAt: typeof playbackAt;
  playForward: typeof playForward;
  statsAt: typeof statsAt;
  BoardRenderer: Pick<typeof BoardRenderer, 'create'>;
}

const CURRENT: ReplayEngine = { createPlayback, playbackAt, playForward, statsAt, BoardRenderer };

// Null for rules no engine was kept for.
export async function loadReplayEngine(rulesVersion: number): Promise<ReplayEngine | null> {
  if (rulesVersion === GAME_RULES_VERSION) return CURRENT;
  return (await FROZEN_ENGINES[rulesVersion]?.()) ?? null;
}
