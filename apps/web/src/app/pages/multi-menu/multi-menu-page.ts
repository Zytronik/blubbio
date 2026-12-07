import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MenuScreen, type MenuLink } from '../../features/menu-screen/menu-screen';

@Component({
  selector: 'app-multi-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuScreen],
  template: `<app-menu-screen title="Multiplayer" mode="multiplayer" [links]="links" />`,
})
export class MultiMenuPage {
  protected readonly links: MenuLink[] = [
    {
      label: 'Play ranked',
      path: '/multi/ranked',
      text: 'Get matched with a player of your skill. Wins and losses move your rank.',
    },
    {
      label: 'Room listing',
      path: '/multi/rooms',
      text: 'Join a room or open your own: versus or a race, with the settings you pick.',
    },
    { label: 'Back', path: '/', back: true },
  ];
}
