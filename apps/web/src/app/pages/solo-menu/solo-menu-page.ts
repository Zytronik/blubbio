import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MenuScreen, type MenuLink } from '../../features/menu-screen/menu-screen';

@Component({
  selector: 'app-solo-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuScreen],
  template: `<app-menu-screen title="Singleplayer" mode="singleplayer" [links]="links" />`,
})
export class SoloMenuPage {
  protected readonly links: MenuLink[] = [
    { label: 'Sprint', path: '/solo/sprint', wiki: 'sprint' },
    { label: 'Highscore', path: '/solo/highscore', wiki: 'highscore' },
    { label: 'Survival', path: '/solo/survival', wiki: 'survival' },
    { label: 'Back', path: '/', back: true },
  ];
}
