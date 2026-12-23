import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { Dialog } from '../../features/dialog/dialog';
import { MenuScreen, type MenuLink } from '../../features/menu-screen/menu-screen';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { MenuSound } from '../../core/audio/menu-sound';
import { DESKTOP_SYSTEM, isDesktopApp } from '../../core/desktop/desktop-app';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormButton, MenuScreen, MenuSound],
  template: `
    <app-menu-screen title="blubb.io" mode="menu" [links]="links()">
      @if (canExit) {
        <div [class]="styles.exit">
          <button type="button" appMenuSound [class]="styles.link" (click)="exiting.set(true)">
            Exit
          </button>
          <p [class]="styles.about">Close the app.</p>
        </div>
      }
    </app-menu-screen>
    <app-dialog [open]="exiting()" title="Exit blubb.io?" (closed)="exiting.set(false)">
      <p [class]="styles.text">This closes the app.</p>
      <div [class]="styles.actions">
        <button type="button" appButton tone="secondary" (click)="exiting.set(false)">Stay</button>
        <button type="button" appButton (click)="exit()">Exit</button>
      </div>
    </app-dialog>
  `,
})
export class StartMenuPage {
  private readonly auth = inject(AuthStore);
  private readonly friends = inject(FriendsStore);
  private readonly desktopSystem = inject(DESKTOP_SYSTEM);

  protected readonly canExit = isDesktopApp();
  protected readonly exiting = signal(false);
  protected readonly styles = {
    exit: css({ display: 'flex', flexDir: 'column', alignItems: 'flex-start', gap: 'field' }),
    link: link(),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    text: css({ textStyle: 'body.default' }),
    actions: css({ display: 'flex', justifyContent: 'flex-end', gap: 'field' }),
  };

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

  protected exit(): void {
    window.close();
  }
}
