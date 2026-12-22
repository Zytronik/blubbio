import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MenuScreen, type MenuLink } from '../../features/menu-screen/menu-screen';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { DESKTOP_SYSTEM } from '../../core/desktop/desktop-app';

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuScreen],
  template: `<app-menu-screen title="blubb.io" mode="menu" [links]="links()" />`,
})
export class StartMenuPage {
  private readonly auth = inject(AuthStore);
  private readonly friends = inject(FriendsStore);
  private readonly desktopSystem = inject(DESKTOP_SYSTEM);

  protected readonly links = computed<MenuLink[]>(() => {
    const requests = this.friends.incomingCount();
    return [
      {
        label: 'Multiplayer',
        path: '/multi',
        text: 'Ranked matches, and rooms to play with friends.',
      },
      { label: 'Singleplayer', path: '/solo', text: 'Sprint, Highscore and Survival on your own.' },
      {
        label: requests > 0 ? `Channel (${requests})` : 'Channel',
        path: '/channel',
        text: "Who's online, the latest news, and your friends.",
      },
      {
        label: 'Configuration',
        path: '/settings',
        text: 'Controls, handling, sound and your profile.',
      },
      { label: 'Wiki', path: '/wiki', text: 'How the game works: its modes, mechanics and terms.' },
      { label: 'Patch notes', path: '/patch-notes', text: 'What changed in each update.' },
      {
        label: 'Roadmap',
        path: '/roadmap',
        text: "What's coming next, and vote for the features you want.",
      },
      ...(this.desktopSystem === null
        ? []
        : [
            {
              label: 'Desktop app',
              path: '/download',
              text: 'Play in its own window on Windows, macOS or Linux.',
            },
          ]),
      ...(this.auth.isAdmin()
        ? [
            {
              label: 'Admin',
              path: '/admin',
              text: 'Running games, rooms, players and the game settings.',
            },
          ]
        : []),
    ];
  });

  constructor() {
    void this.friends.load();
  }
}
