import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="blubb.io" mode="menu" [links]="links" />`,
})
export class StartMenuPage {
  protected readonly links: PageLink[] = [
    { label: 'Multiplayer', path: '/multi' },
    { label: 'Singleplayer', path: '/solo' },
    { label: 'Configuration', path: '/settings' },
    { label: 'Patch notes', path: '/patch-notes' },
  ];
}
