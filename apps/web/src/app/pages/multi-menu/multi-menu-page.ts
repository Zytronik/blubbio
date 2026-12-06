import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-multi-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Multiplayer" mode="multiplayer" [links]="links" />`,
})
export class MultiMenuPage {
  protected readonly links: PageLink[] = [
    { label: 'Play ranked', path: '/multi/ranked', wiki: 'versus' },
    { label: 'Room listing', path: '/multi/rooms', wiki: 'versus' },
    { label: 'Back', path: '/', back: true },
  ];
}
