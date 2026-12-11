import {
  type GameEvent,
  type GameState,
  type RecordedInput,
  advance,
  createGame,
  step,
} from '@blubbio/game';
import type { LiveSolo, SoloProgress } from '@blubbio/shared';
import type { GameDriver, GameFrame } from '../../features/game-stage/game-stage';
import { SOLO_COUNTDOWN_MS, soloBanner } from '../../core/game/solo-banner';

const DELAY_MS = 600;

export class SoloWatcher implements GameDriver {
  private state!: GameState;
  private queue: RecordedInput[] = [];
  private known = 0;
  private knownAt = 0;
  private shown = 0;
  private catchingUp = true;
  private countdownEndsAt = 0;

  get current(): GameState {
    return this.state;
  }

  constructor(game: LiveSolo, now: number) {
    this.restart(game, now);
  }

  restart(game: LiveSolo, now: number): void {
    this.state = createGame(game.settings, game.handling, game.seed);
    this.queue = [];
    this.known = 0;
    this.progress(game, now);
    this.shown = Math.max(0, game.t - DELAY_MS);
    this.catchingUp = true;
    const fresh = game.t === 0 && game.inputs.length === 0;
    this.countdownEndsAt = fresh ? now + DELAY_MS + SOLO_COUNTDOWN_MS : 0;
  }

  progress({ t, inputs }: SoloProgress, now: number): void {
    this.queue.push(...inputs);
    this.known = Math.max(this.known, t);
    this.knownAt = now;
  }

  frame(now: number): GameFrame {
    const estimate = this.known + (now - this.knownAt) - DELAY_MS;
    const target = Math.floor(Math.min(this.known, Math.max(this.shown, estimate)));
    const events: GameEvent[] = [];
    for (let next = this.queue[0]; next && next.t <= target; next = this.queue[0]) {
      this.queue.shift();
      if (next.t < this.state.t) continue;
      const result = step(this.state, next);
      this.state = result.state;
      events.push(...result.events);
    }
    if (target > this.state.t) {
      const result = advance(this.state, target);
      this.state = result.state;
      events.push(...result.events);
    }
    this.shown = Math.max(this.shown, target);
    const shownEvents = this.catchingUp ? [] : events;
    this.catchingUp = false;
    const { status, endedAt } = this.state;
    const countdownLeft = Math.max(0, this.countdownEndsAt - now);
    const banner =
      countdownLeft > SOLO_COUNTDOWN_MS ? null : soloBanner(status, countdownLeft, this.shown);
    return { state: this.state, t: endedAt ?? this.shown, events: shownEvents, banner };
  }
}
