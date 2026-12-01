import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import { AudioService } from '../audio/audio.service';
import { FormButton } from '../forms/form-button';
import { PagePlaceholder, type PageMode } from '../layout/page-placeholder';

/**
 * The game itself. Not a route: it runs inside the page of its mode (`/solo/sprint`, a room, ...),
 * so the URL never shows it. Empty for now.
 */
@Component({
  selector: 'app-game-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder, FormButton],
  template: `
    <app-page-placeholder title="Game" [mode]="mode()">
      <button type="button" appButton (click)="finished.emit()">Finish</button>
    </app-page-placeholder>
  `,
})
export class GameView {
  readonly mode = input.required<PageMode>();
  readonly finished = output();

  constructor() {
    const audio = inject(AudioService);
    audio.playMusic('game');
    inject(DestroyRef).onDestroy(() => audio.playMusic('menu'));
  }
}
