import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { SPRINT_SETTINGS } from '@blubbio/game';
import type { SprintResult } from '@blubbio/shared';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/api/error-message';
import { FormButton } from '../../components/form-button/form-button';
import { formatGameTime } from '../../core/game/format-time';
import { type GameResult, GameView } from './game-view/game-view';
import { GamesApiService } from './games-api.service';
import { saveGuestSprint } from './guest-sprints';
import { SoloResults } from './solo-results/solo-results';
import { Screen } from '../../components/screen/screen';
import { ToastStore } from '../../core/toasts/toast.store';
import { SocketService } from '../../core/rooms/socket.service';
import { SprintLeaderboard } from './sprint-leaderboard/sprint-leaderboard';

const NOT_SAVED = "This run isn't saved. Download the replay to keep it.";

type Phase = { name: 'lobby' } | { name: 'playing' } | { name: 'results'; result: GameResult };

function bestNote({ time, previousBest, rank }: SprintResult): string {
  if (previousBest === null) return `Your first sprint! You're #${rank}.`;
  if (time < previousBest) {
    return `New personal best, ${formatGameTime(previousBest - time)} faster! You're #${rank}.`;
  }
  return `Your best is ${formatGameTime(previousBest)}, #${rank} on the leaderboard.`;
}

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, FormButton, GameView, SoloResults, SprintLeaderboard],
  template: `
    @let current = phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen title="Sprint" mode="sprint" back="/solo">
          <div>
            <button type="button" appButton (click)="play()">Play</button>
          </div>
          <app-sprint-leaderboard />
        </app-screen>
      }
      @case ('playing') {
        <app-game-view
          [settings]="settings"
          (finished)="finish($event)"
          (left)="phase.set({ name: 'lobby' })"
        />
      }
      @case ('results') {
        @if (current.name === 'results') {
          <app-solo-results
            [result]="current.result"
            [note]="note()"
            (again)="play()"
            (closed)="phase.set({ name: 'lobby' })"
          />
        }
      }
    }
  `,
})
export class SprintPage {
  private readonly auth = inject(AuthStore);
  private readonly api = inject(GamesApiService);
  private readonly toasts = inject(ToastStore);

  protected readonly phase = signal<Phase>({ name: 'lobby' });
  protected readonly note = signal<string | null>(null);
  protected readonly settings = SPRINT_SETTINGS;

  constructor() {
    // For the admin's list of running games.
    const { socket } = inject(SocketService);
    effect((onCleanup) => {
      if (this.phase().name !== 'playing') return;
      socket.emit('game:start', 'sprint');
      onCleanup(() => socket.emit('game:end'));
    });
  }

  protected play(): void {
    this.phase.set({ name: 'playing' });
  }

  // Kept in this browser only; the note compares with the guest's own best.
  private saveGuestSprint({ summary }: GameResult): string {
    const time = summary.duration;
    const previousBest = saveGuestSprint({
      time,
      shotsPerSecond: summary.stats.shotsPerSecond,
      achievedAt: new Date().toISOString(),
    });
    const register = 'Register to get on the leaderboards.';
    if (previousBest === null) return `Your first sprint! ${register}`;
    if (time < previousBest) {
      return `New personal best, ${formatGameTime(previousBest - time)} faster! ${register}`;
    }
    return `Your best is ${formatGameTime(previousBest)}. ${register}`;
  }

  protected async finish(result: GameResult): Promise<void> {
    this.phase.set({ name: 'results', result });
    if (result.summary.status !== 'won') {
      this.note.set(NOT_SAVED);
      return;
    }
    this.note.set(null);
    if (this.auth.isGuest()) {
      this.note.set(this.saveGuestSprint(result));
      return;
    }
    const { rulesVersion, seed, handling, inputs } = result.replay;
    try {
      const record = await this.api.submit({
        mode: 'sprint',
        rulesVersion,
        seed,
        handling,
        inputs,
      });
      const shown = this.phase();
      if (record.sprint && shown.name === 'results' && shown.result === result) {
        this.note.set(bestNote(record.sprint));
      }
    } catch (error: unknown) {
      this.toasts.error(`Your game couldn't be saved. ${errorMessage(error)}`);
    }
  }
}
