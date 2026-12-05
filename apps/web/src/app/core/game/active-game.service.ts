import { Injectable, computed, signal } from '@angular/core';
import type { GameMode } from '@blubbio/shared';

const LOSSES: Readonly<Record<GameMode, string>> = {
  sprint: 'This run will be lost.',
  highscore: 'This run will be lost.',
  survival: 'This run will be lost.',
  versus: "You'll forfeit the match.",
};

// The game the player is in, so leaving it asks first. Watching a replay is not playing.
@Injectable({ providedIn: 'root' })
export class ActiveGameService {
  private readonly game = signal<GameMode | null>(null);
  readonly playing = computed(() => this.game() !== null);
  private answer: ((leave: boolean) => void) | null = null;
  private pending: Promise<boolean> | null = null;
  // What leaving would cost, while the player is being asked
  readonly question = signal<string | null>(null);

  // The browser shows its own dialog when the tab is closed or reloaded; its text can't be set.
  private readonly onUnload = (event: BeforeUnloadEvent): void => event.preventDefault();

  start(game: GameMode): void {
    if (this.game() === null) window.addEventListener('beforeunload', this.onUnload);
    this.game.set(game);
  }

  // Once the game is over, leaving costs nothing: a pending question is dropped.
  stop(): void {
    if (this.game() === null) return;
    this.forget();
    this.settle(false);
  }

  confirmLeave(): Promise<boolean> {
    const game = this.game();
    if (game === null) return Promise.resolve(true);
    if (this.pending) return this.pending;
    this.question.set(LOSSES[game]);
    this.pending = new Promise((resolve) => (this.answer = resolve));
    return this.pending;
  }

  reply(leave: boolean): void {
    if (leave) this.forget();
    this.settle(leave);
  }

  private forget(): void {
    this.game.set(null);
    window.removeEventListener('beforeunload', this.onUnload);
  }

  private settle(leave: boolean): void {
    const answer = this.answer;
    this.answer = null;
    this.pending = null;
    this.question.set(null);
    answer?.(leave);
  }
}
