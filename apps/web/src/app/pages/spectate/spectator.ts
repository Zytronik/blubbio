import {
  type GameEvent,
  type GameInput,
  type GameState,
  advance,
  createGame,
  step,
} from '@blubbio/game';
import { MODE_SETTINGS, type LiveGame, type LiveGameProgress } from '@blubbio/shared';
import type { GameDriver, GameFrame } from '../../components/game-stage/game-stage';

// Behind the player by this much, so their next inputs are here before they're due.
const DELAY_MS = 600;

// Plays a watched game again as its inputs come in: the engine is deterministic.
export class Spectator implements GameDriver {
  private state!: GameState;
  private queue: GameInput[] = [];
  // Game time up to which every input is here, and when that was known
  private known = 0;
  private knownAt = 0;
  private shown = 0;
  private catchingUp = true;

  constructor(game: LiveGame, now: number) {
    this.restart(game, now);
  }

  restart(game: LiveGame, now: number): void {
    this.state = createGame(MODE_SETTINGS[game.mode], game.handling, game.seed);
    this.queue = [];
    this.known = 0;
    this.progress(game, now);
    this.shown = Math.max(0, game.t - DELAY_MS);
    this.catchingUp = true;
  }

  progress({ t, inputs }: LiveGameProgress, now: number): void {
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
    // The game so far plays in one go on joining; its effects would all go off at once.
    const shownEvents = this.catchingUp ? [] : events;
    this.catchingUp = false;
    const { status, endedAt } = this.state;
    const banner = status === 'won' ? 'Finished!' : status === 'lost' ? 'Topped out' : null;
    return { state: this.state, t: endedAt ?? this.shown, events: shownEvents, banner };
  }
}
