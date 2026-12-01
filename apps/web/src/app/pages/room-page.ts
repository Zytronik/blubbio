import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder [title]="'Room ' + roomId()" mode="rooms" [links]="links" />`,
})
export class RoomPage {
  /** From the route, `/rooms/:roomId` */
  readonly roomId = input.required<string>();

  protected readonly links: PageLink[] = [
    { label: 'Play', path: '/game' },
    { label: 'Leave', path: '/multi/rooms' },
  ];
}
