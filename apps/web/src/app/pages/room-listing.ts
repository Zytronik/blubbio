import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-room-listing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Rooms" mode="rooms" [links]="links" />`,
})
export class RoomListing {
  protected readonly links: PageLink[] = [
    { label: 'A room', path: '/rooms/example' },
    { label: 'Back', path: '/multi', back: true },
  ];
}
