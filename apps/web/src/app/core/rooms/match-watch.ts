import {
  INPUT_GRACE_MS,
  MATCH_TICK_MS,
  type MatchSnapshot,
  advanceClient,
  createMatchClient,
} from '@blubbio/shared';
import { MatchPlayback } from './match-playback';

const WATCH_DELAY_MS = INPUT_GRACE_MS.max + MATCH_TICK_MS;
const NO_SEAT = -1;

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
