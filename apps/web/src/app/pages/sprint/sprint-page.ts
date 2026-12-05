import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormButton } from '../../components/form-button/form-button';
import { GameView } from '../../components/game-view/game-view';
import { Screen } from '../../components/screen/screen';
import { SoloLeaderboard } from '../../components/solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../../components/solo-results/solo-results';
import { SoloRun } from '../../core/game/solo-run';

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, FormButton, GameView, SoloResults, SoloLeaderboard],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen title="Sprint" mode="sprint" back="/solo">
          <div>
            <button type="button" appButton [pending]="run.starting()" (click)="play()">
              Play
            </button>
          </div>
          <app-solo-leaderboard mode="sprint" variant="standard" />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            mode="sprint"
            [settings]="current.settings"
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
export class SprintPage {
  protected readonly run = inject(SoloRun);

  protected play(): void {
    void this.run.play('sprint', 'standard');
  }
}
