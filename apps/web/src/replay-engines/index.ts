// Written by `npm run game:freeze`: the engines of earlier rules versions, loaded only to watch
// replays played under them.
import type { ReplayEngine } from '../app/core/replays/replay-engines';

export const FROZEN_ENGINES: Partial<Record<number, () => Promise<ReplayEngine>>> = {};
