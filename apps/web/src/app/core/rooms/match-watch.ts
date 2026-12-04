import type { GameEvent, MatchState, SeatedInput } from '@blubbio/game';
import {
  INPUT_GRACE_MS,
  MATCH_TICK_MS,
  type ClientUpdate,
  type MatchClient,
  type MatchSnapshot,
  type MatchStart,
  type MatchTick,
  advanceClient,
  createMatchClient,
  receiveInput,
  receiveTick,
} from '@blubbio/shared';

// Watchers see the match this late: by then the server has every input, so nothing rewinds.
const WATCH_DELAY_MS = INPUT_GRACE_MS.max + MATCH_TICK_MS;
// A watcher has no board of its own.
const NO_SEAT = -1;

// An admin's view of a room's match: every board from the inputs, a little behind the players.
export class MatchWatch {
  readonly seat = null;
  private client: MatchClient;
  private events: GameEvent[][];
  private stopped = false;

  constructor(snapshot: MatchSnapshot) {
    this.client = createMatchClient(snapshot, NO_SEAT);
    this.events = snapshot.start.playerIds.map(() => []);
  }

  get start(): MatchStart {
    return this.client.start;
  }

  get state(): MatchState {
    return this.client.head;
  }

  // Negative during the countdown
  gameTime(serverTime: number): number {
    return Math.floor(serverTime - this.client.start.startsAt) - WATCH_DELAY_MS;
  }

  update(t: number): GameEvent[][] {
    if (!this.stopped && t >= 0) this.apply(advanceClient(this.client, t));
    const { events } = this;
    this.events = events.map(() => []);
    return events;
  }

  receiveInput(input: SeatedInput): void {
    if (!this.stopped) this.apply(receiveInput(this.client, input));
  }

  // Returns whether this match differs from the server's.
  receiveTick(tick: MatchTick): boolean {
    const { client, desynced } = receiveTick(this.client, tick);
    this.client = client;
    return desynced;
  }

  resync(snapshot: MatchSnapshot): void {
    const head = this.client.head.t;
    this.client = advanceClient(createMatchClient(snapshot, NO_SEAT), head).client;
  }

  stop(): void {
    this.stopped = true;
  }

  private apply({ client, events }: ClientUpdate): void {
    this.client = client;
    this.events = this.events.map((shown, seat) => [...shown, ...(events[seat] ?? [])]);
  }
}
