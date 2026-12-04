import {
  INPUT_GRACE_MS,
  MATCH_TICK_MS,
  type MatchSnapshot,
  advanceClient,
  createMatchClient,
} from '@blubbio/shared';
import { MatchPlayback } from './match-playback';

// Watchers see the match this late: by then the server has every input, so nothing rewinds.
const WATCH_DELAY_MS = INPUT_GRACE_MS.max + MATCH_TICK_MS;
// A watcher has no board of its own.
const NO_SEAT = -1;

// A watcher's view of a room's match: every board from the inputs, a little behind the players.
export class MatchWatch extends MatchPlayback {
  constructor(snapshot: MatchSnapshot) {
    super(snapshot, NO_SEAT);
  }

  get seat(): null {
    return null;
  }

  gameTime(serverTime: number): number {
    return Math.floor(serverTime - this.client.start.startsAt) - WATCH_DELAY_MS;
  }

  resync(snapshot: MatchSnapshot): void {
    const head = this.client.head.t;
    this.client = advanceClient(createMatchClient(snapshot, NO_SEAT), head).client;
  }
}
