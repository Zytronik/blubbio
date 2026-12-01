import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SPRINT_SETTINGS } from '@blubbio/shared';
import { FormButton } from '../forms/form-button';
import { type GameResult, GameView } from '../game/game-view';
import { SoloResults } from '../game/solo-results';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

/** The lobby, the game and its results, all on this one URL. */
type Phase = { name: 'lobby' } | { name: 'playing' } | { name: 'results'; result: GameResult };

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder, FormButton, GameView, SoloResults],
  template: `
    @let current = phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-page-placeholder title="Sprint" mode="sprint" [links]="links">
          <button type="button" appButton (click)="play()">Play</button>
        </app-page-placeholder>
      }
      @case ('playing') {
        <app-game-view
          [settings]="settings"
          (finished)="phase.set({ name: 'results', result: $event })"
          (left)="phase.set({ name: 'lobby' })"
        />
      }
      @case ('results') {
        @if (current.name === 'results') {
          <app-solo-results
            [result]="current.result"
            (again)="play()"
            (closed)="phase.set({ name: 'lobby' })"
          />
        }
      }
    }
  `,
})
export class SprintPage {
  protected readonly phase = signal<Phase>({ name: 'lobby' });
  protected readonly settings = SPRINT_SETTINGS;
  protected readonly links: PageLink[] = [{ label: 'Back', path: '/solo', back: true }];

  protected play(): void {
    this.phase.set({ name: 'playing' });
  }
}
