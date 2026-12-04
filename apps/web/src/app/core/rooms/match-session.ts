import type { GameEvent, MatchState, PlayerInput, SeatedInput } from '@blubbio/game';
import {
  type ClientUpdate,
  type InputResult,
  type MatchClient,
  type MatchSnapshot,
  type MatchStart,
  type MatchTick,
  advanceClient,
  createMatchClient,
  dropUnacked,
  playInput,
  receiveAck,
  receiveInput,
  receiveTick,
  resyncClient,
} from '@blubbio/shared';
import { KeyInputs } from '../game/key-inputs';
import type { ActionEvent } from '../game/keyboard';

// For tuning in playtests
export type MatchNumbers = Pick<MatchClient, 'graces' | 'moved' | 'deepestRewind'> & {
  resyncs: number;
};

// A player's side of a match (see MatchClient). Events wait here for the next frame to draw them.
export class MatchSession {
  private client: MatchClient;
  private events: GameEvent[][];
  private stopped = false;
  private resyncs = 0;
  private readonly keys = new KeyInputs();

  constructor(
    snapshot: MatchSnapshot,
    seat: number,
    private readonly send: (input: PlayerInput) => void,
  ) {
    this.client = createMatchClient(snapshot, seat);
    this.events = snapshot.start.playerIds.map(() => []);
  }

  get start(): MatchStart {
    return this.client.start;
  }

  get seat(): number {
    return this.client.seat;
  }

  get state(): MatchState {
    return this.client.head;
  }

  get numbers(): MatchNumbers {
    const { graces, moved, deepestRewind } = this.client;
    return { graces, moved, deepestRewind, resyncs: this.resyncs };
  }

  // Negative during the countdown
  gameTime(serverTime: number): number {
    return Math.floor(serverTime - this.client.start.startsAt);
  }

  act(event: ActionEvent, t: number): void {
    const playing = !this.stopped && t >= 0 && this.state.boards[this.seat]?.status === 'playing';
    for (const input of this.keys.read(event, playing ? t : null)) this.play(input);
  }

  // The events since the last frame, one list per seat
  update(t: number): GameEvent[][] {
    if (!this.stopped && t >= 0) {
      for (const input of this.keys.start()) this.play(input);
      this.apply(advanceClient(this.client, t));
    }
    const { events } = this;
    this.events = events.map(() => []);
    return events;
  }

  receiveInput(input: SeatedInput): void {
    if (!this.stopped) this.apply(receiveInput(this.client, input));
  }

  receiveAck(result: InputResult): void {
    this.client = receiveAck(this.client, result);
  }

  // Returns whether this match differs from the server's.
  receiveTick(tick: MatchTick): boolean {
    const { client, desynced } = receiveTick(this.client, tick);
    this.client = client;
    return desynced;
  }

  disconnected(): void {
    this.client = dropUnacked(this.client);
  }

  resync(snapshot: MatchSnapshot): void {
    this.client = resyncClient(this.client, snapshot);
    this.resyncs++;
  }

  // The server ended the match: it stays as it is.
  stop(): void {
    this.stopped = true;
  }

  private play(input: PlayerInput): void {
    this.apply(playInput(this.client, input));
    const sent = this.client.unacked.at(-1);
    if (sent) this.send(sent.input);
  }

  private apply({ client, events }: ClientUpdate): void {
    this.client = client;
    this.events = this.events.map((shown, seat) => [...shown, ...(events[seat] ?? [])]);
  }
}
