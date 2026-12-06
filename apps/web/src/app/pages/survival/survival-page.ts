import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { defaultVariant } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { GameView } from '../../features/game-view/game-view';
import type { LeaderboardExtra } from '../../features/leaderboard-table/leaderboard-table';
import { Screen } from '../../ui/screen/screen';
import { SoloLeaderboard } from '../../features/solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../../features/solo-results/solo-results';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { SoloRun } from '../../core/game/solo-run';
import { StartPicker } from './features/start-picker/start-picker';

@Component({
  selector: 'app-survival-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, FormButton, StartPicker, GameView, SoloResults, SoloLeaderboard],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen title="Survival" mode="survival" back="/solo">
          <div [class]="styles.panel">
            <p [class]="styles.about">
              Rows push in faster and messier as time goes on. Stay alive as long as you can.
            </p>
            @if (startSettings.isLoading()) {
              <span [class]="loading" role="status" aria-label="Loading the head starts"></span>
            } @else if (offersHeadStarts()) {
              @if (startSettings.value(); as played) {
                <app-start-picker [settings]="played.settings" [(selected)]="headStart" />
              }
            }
            <div>
              <button type="button" appButton [pending]="run.starting()" (click)="play()">
                Play
              </button>
            </div>
          </div>
          <app-solo-leaderboard mode="survival" [variant]="variant" [extras]="extras()" />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            mode="survival"
            [settings]="current.settings"
            [options]="current.options"
            (finished)="run.finish($event)"
            (left)="run.toLobby()"
          />
        }
      }
      @case ('results') {
        @if (current.name === 'results') {
          <app-solo-results
            [result]="current.result"
            [note]="run.note()"
            (again)="play()"
            (closed)="run.toLobby()"
          />
        }
      }
    }
  `,
})
export class SurvivalPage {
  private readonly gameSettings = inject(GameSettingsApiService);
  protected readonly run = inject(SoloRun);

  protected readonly variant = defaultVariant('survival');
  protected readonly extras = computed((): LeaderboardExtra[] =>
    this.offersHeadStarts() ? ['headStart'] : [],
  );
  // ms into the levels; kept from run to run
  protected readonly headStart = signal(0);
  // The head starts the settings offer, with the levels they start at
  protected readonly startSettings = resource({
    loader: () => this.gameSettings.current('survival', this.variant),
  });
  protected readonly offersHeadStarts = computed(
    () => (this.startSettings.value()?.settings.headStarts.length ?? 0) > 0,
  );
  protected readonly loading = spinner();
  protected readonly styles = {
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    toastLoadErrors(this.startSettings, 'The head starts');
  }

  protected play(): void {
    const headStart = this.offersHeadStarts() ? this.headStart() : 0;
    void this.run.play('survival', this.variant, { mods: [], headStart });
  }
}
