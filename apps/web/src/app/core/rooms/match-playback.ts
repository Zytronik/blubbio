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

export abstract class MatchPlayback {
  protected client: MatchClient;
  protected stopped = false;
  private events: GameEvent[][];

  constructor(snapshot: MatchSnapshot, seat: number) {
    this.client = createMatchClient(snapshot, seat);
    this.events = snapshot.start.playerIds.map(() => []);
  }

  abstract get seat(): number | null;

  get start(): MatchStart {
    return this.client.start;
  }

  get state(): MatchState {
    return this.client.head;
  }

  abstract gameTime(serverTime: number): number;

  abstract resync(snapshot: MatchSnapshot): void;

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

  receiveTick(tick: MatchTick): boolean {
    const { client, desynced } = receiveTick(this.client, tick);
    this.client = client;
    return desynced;
  }

  stop(): void {
    this.stopped = true;
  }

  protected beforeFrame(): void {}

  protected apply({ client, events }: ClientUpdate): void {
    this.client = client;
    this.events = this.events.map((shown, seat) => [...shown, ...(events[seat] ?? [])]);
  }
}
