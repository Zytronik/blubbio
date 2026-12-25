import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { css } from 'styled-system/css';
import { Dialog } from '../../features/dialog/dialog';
import { MenuScreen, type MenuEntry } from '../../features/menu-screen/menu-screen';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { DESKTOP_SYSTEM, isDesktopApp } from '../../core/desktop/desktop-app';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormButton, MenuScreen],
  template: `
    <app-menu-screen title="blubb.io" mode="menu" [links]="links()" />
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

  protected readonly exiting = signal(false);
  protected readonly styles = {
    text: css({ textStyle: 'body.default' }),
    actions: css({ display: 'flex', justifyContent: 'flex-end', gap: 'field' }),
  };

  protected readonly links = computed<MenuEntry[]>(() => {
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
      ...(isDesktopApp()
        ? [
            {
              label: 'Exit',
              text: 'Close the app.',
              back: true,
              action: (): void => this.exiting.set(true),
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
