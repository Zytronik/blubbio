import type { ReplayEngine } from '../../app/core/replays/replay-engines';
import { createPlayback, playForward, playbackAt, statsAt } from './game.mjs';
import { BoardRenderer } from './visuals.mjs';

// Rules version 3. Its types may differ from today's; replays only use what all share.
export const engine = {
  createPlayback,
  playbackAt,
  playForward,
  statsAt,
  BoardRenderer,
} as unknown as ReplayEngine;
