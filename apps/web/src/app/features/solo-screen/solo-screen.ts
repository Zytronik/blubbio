import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NO_OPTIONS, type SoloOptions } from '@blubbio/game';
import type { SoloMode, Variant } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { SoloRun } from '../../core/game/solo-run';
import { FormButton } from '../../ui/form-button/form-button';
import { Screen } from '../../ui/screen/screen';
import { GameView } from '../game-view/game-view';
import type { LeaderboardExtra } from '../leaderboard-table/leaderboard-table';
import { SoloLeaderboard } from '../solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../solo-results/solo-results';

// A solo mode's page: the lobby with what the player picks before a run (the content), a run,
// its results.
@Component({
  selector: 'app-solo-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, FormButton, GameView, SoloResults, SoloLeaderboard],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen [title]="title()" [mode]="mode()" back="/solo">
          <div [class]="styles.panel">
            @if (about(); as about) {
              <p [class]="styles.about">{{ about }}</p>
            }
            <ng-content />
            <div>
              <button type="button" appButton [pending]="run.starting()" (click)="play()">
                Play
              </button>
            </div>
          </div>
          <app-solo-leaderboard [mode]="mode()" [variant]="variant()" [extras]="extras()" />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            [mode]="mode()"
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
export class SoloScreen {
  readonly mode = input.required<SoloMode>();
  readonly variant = input.required<Variant>();
  readonly title = input.required<string>();
  readonly about = input<string>();
  // Kept from run to run, so Again plays with them too
  readonly options = input<SoloOptions>(NO_OPTIONS);
  readonly extras = input<readonly LeaderboardExtra[]>([]);

  protected readonly run = inject(SoloRun);
  protected readonly styles = {
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  protected play(): void {
    void this.run.play(this.mode(), this.variant(), this.options());
  }
}
