import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormButton } from '../forms/form-button';
import { GameView } from '../game/game-view';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder, FormButton, GameView],
  template: `
    @if (playing()) {
      <app-game-view mode="rooms" (finished)="playing.set(false)" />
    } @else {
      <app-page-placeholder [title]="'Room ' + roomId()" mode="rooms" [links]="links">
        <button type="button" appButton (click)="playing.set(true)">Start</button>
      </app-page-placeholder>
    }
  `,
})
export class RoomPage {
  /** From the route, `/rooms/:roomId` */
  readonly roomId = input.required<string>();

  /** The game runs on the room's URL, which stays the same. */
  protected readonly playing = signal(false);
  protected readonly links: PageLink[] = [{ label: 'Leave', path: '/multi/rooms', back: true }];
}
