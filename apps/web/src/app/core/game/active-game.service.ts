import { Injectable, computed, signal } from '@angular/core';
import type { GameMode } from '@blubbio/shared';

const LOSSES: Readonly<Record<GameMode, string>> = {
  sprint: 'This run will be lost.',
  highscore: 'This run will be lost.',
  survival: 'This run will be lost.',
  versus: "You'll forfeit the match.",
};

@Injectable({ providedIn: 'root' })
export class ActiveGameService {
  private readonly game = signal<GameMode | null>(null);
  readonly playing = computed(() => this.game() !== null);
  private answer: ((leave: boolean) => void) | null = null;
  private pending: Promise<boolean> | null = null;
  readonly question = signal<string | null>(null);

  private readonly onUnload = (event: BeforeUnloadEvent): void => event.preventDefault();

  start(game: GameMode): void {
    if (this.game() === null) window.addEventListener('beforeunload', this.onUnload);
    this.game.set(game);
  }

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
