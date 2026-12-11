import {
  type GameEdit,
  type GameEvent,
  type RecordedInput,
  type GameSettings,
  type GameState,
  type HandlingSettings,
  type Replay,
  GAME_RULES_VERSION,
  advance,
  createGame,
  step,
} from '@blubbio/game';
import { KeyInputs } from './key-inputs';
import type { ActionEvent } from './keyboard';

export class GameSession {
  state!: GameState;
  private seed = 0;
  private inputs: RecordedInput[] = [];
  private startsAt = 0;
  private readonly keys = new KeyInputs();

  constructor(
    private readonly settings: GameSettings,
    private handling: HandlingSettings,
    private readonly countdown: number,
    now: number,
  ) {
    this.restart(now);
  }

  restart(now: number): void {
    this.seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    this.inputs = [];
    this.state = createGame(this.settings, this.handling, this.seed);
    this.startsAt = now + this.countdown;
    this.keys.restart();
  }

  useHandling(handling: HandlingSettings): void {
    if (handling === this.handling) return;
    this.handling = handling;
    this.state = { ...this.state, handling };
  }

  countdownLeft(now: number): number {
    return Math.max(0, this.startsAt - now);
  }

  gameTime(now: number): number {
    return Math.max(0, Math.floor(now - this.startsAt));
  }

  act(event: ActionEvent): GameEvent[] {
    const t = this.isRunning(event.time) ? Math.max(this.state.t, this.gameTime(event.time)) : null;
    return this.keys.read(event, t).flatMap((input) => this.apply(input));
  }

  edit(edit: GameEdit, now: number): GameEvent[] {
    if (this.state.status !== 'playing') return [];
    return this.apply({ t: Math.max(this.state.t, this.gameTime(now)), type: 'edit', edit });
  }

  update(now: number): GameEvent[] {
    if (!this.isRunning(now)) return [];
    const events = this.keys.start().flatMap((input) => this.apply(input));
    const result = advance(this.state, Math.max(this.state.t, this.gameTime(now)));
    this.state = result.state;
    return [...events, ...result.events];
  }

  inputsFrom(index: number): RecordedInput[] {
    return this.inputs.slice(index);
  }

  replay(): Replay<RecordedInput> {
    return {
      rulesVersion: GAME_RULES_VERSION,
      settings: this.settings,
      handling: this.handling,
      seed: this.seed,
      inputs: [...this.inputs],
      duration: this.state.endedAt ?? this.state.t,
    };
  }

  private isRunning(now: number): boolean {
    return now >= this.startsAt && this.state.status === 'playing';
  }

  private apply(input: RecordedInput): GameEvent[] {
    this.inputs.push(input);
    const result = step(this.state, input);
    this.state = result.state;
    return result.events;
  }
}
