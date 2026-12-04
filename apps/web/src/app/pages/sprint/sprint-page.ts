import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import type { ModeSettings, SprintResult } from '@blubbio/shared';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/api/error-message';
import { FormButton } from '../../components/form-button/form-button';
import { formatGameTime } from '../../core/game/format-time';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { type GameResult, GameView } from './game-view/game-view';
import { GamesApiService } from './games-api.service';
import { saveGuestSprint } from './guest-sprints';
import { SoloResults } from './solo-results/solo-results';
import { Screen } from '../../components/screen/screen';
import { ToastStore } from '../../core/toasts/toast.store';
import { SprintLeaderboard } from './sprint-leaderboard/sprint-leaderboard';

const NOT_SAVED = "This run isn't saved. Download the replay to keep it.";

type Phase =
  | { name: 'lobby' }
  | { name: 'playing'; settings: ModeSettings }
  | { name: 'results'; result: GameResult };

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
            <button type="button" appButton [pending]="starting()" (click)="play()">Play</button>
          </div>
          <app-sprint-leaderboard />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            mode="sprint"
            [settings]="current.settings"
            (finished)="finish($event)"
            (left)="phase.set({ name: 'lobby' })"
          />
        }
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
  private readonly gameSettings = inject(GameSettingsApiService);

  protected readonly phase = signal<Phase>({ name: 'lobby' });
  protected readonly note = signal<string | null>(null);
  protected readonly starting = signal(false);

  // Each game asks for the current settings: an admin may have changed them since the last.
  protected async play(): Promise<void> {
    this.starting.set(true);
    try {
      this.phase.set({ name: 'playing', settings: await this.gameSettings.current('sprint') });
    } catch (error: unknown) {
      this.toasts.error(`The game couldn't start. ${errorMessage(error)}`);
      this.phase.set({ name: 'lobby' });
    } finally {
      this.starting.set(false);
    }
  }

  // Kept in this browser only; the note compares with the guest's own best.
  private saveGuestSprint({ summary, settingsId }: GameResult): string {
    const time = summary.duration;
    const previousBest = saveGuestSprint({
      settingsId,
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
        settingsId: result.settingsId,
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
