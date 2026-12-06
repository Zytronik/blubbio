import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-solo-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Singleplayer" mode="singleplayer" [links]="links" />`,
})
export class SoloMenuPage {
  protected readonly links: PageLink[] = [
    { label: 'Sprint', path: '/solo/sprint', wiki: 'sprint' },
    { label: 'Highscore', path: '/solo/highscore', wiki: 'highscore' },
    { label: 'Survival', path: '/solo/survival', wiki: 'survival' },
    { label: 'Back', path: '/', back: true },
  ];
}
