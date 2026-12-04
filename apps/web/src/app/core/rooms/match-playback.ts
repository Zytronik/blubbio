import type { GameEvent, MatchState, SeatedInput } from '@blubbio/game';
import {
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

// A match played on this screen from its inputs, by a player (MatchSession) or a watcher
// (MatchWatch). Events wait here for the next frame to draw them.
export abstract class MatchPlayback {
  protected client: MatchClient;
  protected stopped = false;
  private events: GameEvent[][];

  constructor(snapshot: MatchSnapshot, seat: number) {
    this.client = createMatchClient(snapshot, seat);
    this.events = snapshot.start.playerIds.map(() => []);
  }

  // The player's own seat; null when watching
  abstract get seat(): number | null;

  get start(): MatchStart {
    return this.client.start;
  }

  get state(): MatchState {
    return this.client.head;
  }

  // Negative during the countdown
  abstract gameTime(serverTime: number): number;

  abstract resync(snapshot: MatchSnapshot): void;

  // The events since the last frame, one list per seat
  update(t: number): GameEvent[][] {
    if (!this.stopped && t >= 0) {
      this.beforeFrame();
      this.apply(advanceClient(this.client, t));
    }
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

  // The server ended the match: it stays as it is.
  stop(): void {
    this.stopped = true;
  }

  protected beforeFrame(): void {}

  protected apply({ client, events }: ClientUpdate): void {
    this.client = client;
    this.events = this.events.map((shown, seat) => [...shown, ...(events[seat] ?? [])]);
  }
}
