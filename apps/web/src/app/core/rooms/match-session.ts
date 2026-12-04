import type { PlayerInput } from '@blubbio/game';
import {
  type InputResult,
  type MatchClient,
  type MatchSnapshot,
  dropUnacked,
  playInput,
  receiveAck,
  resyncClient,
} from '@blubbio/shared';
import { KeyInputs } from '../game/key-inputs';
import type { ActionEvent } from '../game/keyboard';
import { MatchPlayback } from './match-playback';

// For tuning in playtests
type MatchNumbers = Pick<MatchClient, 'graces' | 'moved' | 'deepestRewind'> & {
  resyncs: number;
};

// A player's side of a match (see MatchClient): their own inputs count at once.
export class MatchSession extends MatchPlayback {
  private resyncs = 0;
  private readonly keys = new KeyInputs();

  constructor(
    snapshot: MatchSnapshot,
    seat: number,
    private readonly send: (input: PlayerInput) => void,
  ) {
    super(snapshot, seat);
  }

  get seat(): number {
    return this.client.seat;
  }

  get numbers(): MatchNumbers {
    const { graces, moved, deepestRewind } = this.client;
    return { graces, moved, deepestRewind, resyncs: this.resyncs };
  }

  gameTime(serverTime: number): number {
    return Math.floor(serverTime - this.client.start.startsAt);
  }

  act(event: ActionEvent, t: number): void {
    const playing = !this.stopped && t >= 0 && this.state.boards[this.seat]?.status === 'playing';
    for (const input of this.keys.read(event, playing ? t : null)) this.play(input);
  }

  receiveAck(result: InputResult): void {
    this.client = receiveAck(this.client, result);
  }

  disconnected(): void {
    this.client = dropUnacked(this.client);
  }

  resync(snapshot: MatchSnapshot): void {
    this.client = resyncClient(this.client, snapshot);
    this.resyncs++;
  }

  // Keys held since before the start count from its first frame.
  protected override beforeFrame(): void {
    for (const input of this.keys.start()) this.play(input);
  }

  private play(input: PlayerInput): void {
    this.apply(playInput(this.client, input));
    const sent = this.client.unacked.at(-1);
    if (sent) this.send(sent.input);
  }
}
