import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-solo-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Singleplayer" mode="singleplayer" [links]="links" />`,
})
export class SoloMenu {
  protected readonly links: PageLink[] = [
    { label: 'Sprint', path: '/solo/sprint' },
    { label: 'Highscore', path: '/solo/score' },
    { label: 'Back', path: '/', back: true },
  ];
}
