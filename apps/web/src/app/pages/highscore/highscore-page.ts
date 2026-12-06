import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { MOD_IDS, type ModId } from '@blubbio/game';
import { defaultVariant } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { GameView } from '../../features/game-view/game-view';
import { Screen } from '../../ui/screen/screen';
import type { LeaderboardExtra } from '../../features/leaderboard-table/leaderboard-table';
import { SoloLeaderboard } from '../../features/solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../../features/solo-results/solo-results';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { SoloRun } from '../../core/game/solo-run';
import { ModPicker } from './features/mod-picker/mod-picker';

@Component({
  selector: 'app-highscore-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, FormButton, ModPicker, GameView, SoloResults, SoloLeaderboard],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen title="Highscore" mode="highscore" back="/solo">
          <div [class]="styles.panel">
            <p [class]="styles.about">
              Every bubble you clear brings the next level closer: faster, messier, more points.
            </p>
            @if (modSettings.isLoading()) {
              <span [class]="loading" role="status" aria-label="Loading the mods"></span>
            } @else if (offersMods()) {
              @if (modSettings.value(); as played) {
                <app-mod-picker [settings]="played.settings" [(selected)]="mods" />
              }
            }
            <div>
              <button type="button" appButton [pending]="run.starting()" (click)="play()">
                Play
              </button>
            </div>
          </div>
          <app-solo-leaderboard mode="highscore" [variant]="variant" [extras]="extras()" />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            mode="highscore"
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
export class HighscorePage {
  private readonly gameSettings = inject(GameSettingsApiService);
  protected readonly run = inject(SoloRun);

  protected readonly variant = defaultVariant('highscore');
  protected readonly extras = computed((): LeaderboardExtra[] =>
    this.offersMods() ? ['mods'] : [],
  );
  // Kept from run to run
  protected readonly mods = signal<ModId[]>([]);
  // The mods the settings offer, with their multipliers
  protected readonly modSettings = resource({
    loader: () => this.gameSettings.current('highscore', this.variant),
  });
  protected readonly offersMods = computed(() => {
    const offered = this.modSettings.value()?.settings.mods;
    return offered !== undefined && MOD_IDS.some((id) => offered[id] !== null);
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    toastLoadErrors(this.modSettings, 'The mods');
  }

  protected play(): void {
    const mods = this.offersMods() ? this.mods() : [];
    void this.run.play('highscore', this.variant, { mods, headStart: 0 });
  }
}
