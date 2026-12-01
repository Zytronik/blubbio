import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormButton } from '../forms/form-button';
import { GameView } from '../game/game-view';
import { SoloResults } from '../game/solo-results';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

/** The lobby, the game and its results, all on this one URL. */
type Phase = 'lobby' | 'playing' | 'results';

@Component({
  selector: 'app-score-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder, FormButton, GameView, SoloResults],
  template: `
    @switch (phase()) {
      @case ('lobby') {
        <app-page-placeholder title="Highscore" mode="highscore" [links]="links">
          <button type="button" appButton (click)="phase.set('playing')">Play</button>
        </app-page-placeholder>
      }
      @case ('playing') {
        <app-game-view mode="highscore" (finished)="phase.set('results')" />
      }
      @case ('results') {
        <app-solo-results
          mode="highscore"
          (again)="phase.set('playing')"
          (closed)="phase.set('lobby')"
        />
      }
    }
  `,
})
export class ScorePage {
  protected readonly phase = signal<Phase>('lobby');
  protected readonly links: PageLink[] = [{ label: 'Back', path: '/solo', back: true }];
}
