import { Injectable, effect, inject, untracked } from '@angular/core';
import { ActiveGameService } from '../game/active-game.service';
import { SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { ToastStore } from '../toasts/toast.store';

const NAMES = new Intl.ListFormat('en');

@Injectable({ providedIn: 'root' })
export class FriendAlerts {
  private readonly activeGame = inject(ActiveGameService);
  private readonly toasts = inject(ToastStore);
  private readonly settings = inject(SettingsStore);
  private readonly cameOnlineDuringGame = new Set<string>();

  constructor() {
    inject(SocketService).socket.on('friend:online', (username) => {
      if (this.activeGame.playing()) this.cameOnlineDuringGame.add(username);
      else this.announce([username]);
    });
    effect(() => {
      if (this.activeGame.playing()) return;
      untracked(() => this.announceAfterGame());
    });
  }

  private announceAfterGame(): void {
    const usernames = [...this.cameOnlineDuringGame];
    this.cameOnlineDuringGame.clear();
    if (usernames.length > 0) this.announce(usernames);
  }

  private announce(usernames: string[]): void {
    if (!this.settings.settings().notifications.friendsOnline) return;
    const verb = usernames.length === 1 ? 'is' : 'are';
    this.toasts.success(`${NAMES.format(usernames)} ${verb} online.`);
  }
}
