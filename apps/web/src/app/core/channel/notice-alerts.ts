import { Injectable, effect, inject, untracked } from '@angular/core';
import type { AdminMessage, SocialServerEvents } from '@blubbio/shared';
import { ActiveGameService } from '../game/active-game.service';
import { SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { ToastStore } from '../toasts/toast.store';
import { FriendsStore } from './friends.store';
import { NoticesStore } from './notices.store';

type FriendEvent = Exclude<keyof SocialServerEvents, 'admin:message'>;

const NAMES = new Intl.ListFormat('en');

const TEXTS: Readonly<Record<FriendEvent, { one: string; many: string }>> = {
  'friend:online': { one: 'is online.', many: 'are online.' },
  'friend:requested': {
    one: 'wants to be your friend. Answer in the Channel.',
    many: 'want to be your friends. Answer in the Channel.',
  },
  'friend:accepted': {
    one: 'accepted your friend request.',
    many: 'accepted your friend requests.',
  },
};

@Injectable({ providedIn: 'root' })
export class NoticeAlerts {
  private readonly activeGame = inject(ActiveGameService);
  private readonly toasts = inject(ToastStore);
  private readonly settings = inject(SettingsStore);
  private readonly friends = inject(FriendsStore);
  private readonly notices = inject(NoticesStore);
  private readonly heldBack = new Map<FriendEvent, Set<string>>();
  private readonly heldMessages: AdminMessage[] = [];
  private readonly askedBefore = new Set<string>();

  constructor() {
    const { socket } = inject(SocketService);
    socket.on('admin:message', (message) => {
      void this.notices.load();
      if (message.priority === 'normal' && this.activeGame.playing()) {
        this.heldMessages.push(message);
      } else {
        this.showMessage(message);
      }
    });
    socket.on('friend:online', (username) => this.receive('friend:online', username));
    socket.on('connect', () => void this.notices.load());
    socket.on('friend:accepted', (username) => {
      this.reload();
      this.receive('friend:accepted', username);
    });
    socket.on('friend:requested', (username) => {
      this.reload();
      if (this.askedBefore.has(username)) return;
      this.askedBefore.add(username);
      this.receive('friend:requested', username);
    });
    effect(() => {
      if (this.activeGame.playing()) return;
      untracked(() => this.announceHeldBack());
    });
  }

  private reload(): void {
    void this.friends.load();
    void this.notices.load();
  }

  private receive(event: FriendEvent, username: string): void {
    if (!this.activeGame.playing()) {
      this.announce(event, [username]);
      return;
    }
    const usernames = this.heldBack.get(event) ?? new Set();
    this.heldBack.set(event, usernames.add(username));
  }

  private announceHeldBack(): void {
    for (const [event, usernames] of this.heldBack) this.announce(event, [...usernames]);
    this.heldBack.clear();
    for (const message of this.heldMessages.splice(0)) this.showMessage(message);
  }

  private showMessage({ text, priority }: AdminMessage): void {
    this.toasts.success(
      `Message from the blubb.io team: ${text}`,
      priority === 'high' ? { level: 'high', link: null } : { level: 'normal' },
    );
  }

  private announce(event: FriendEvent, usernames: string[]): void {
    const wanted = this.settings.settings().notifications.friendsOnline;
    if (event === 'friend:online' && !wanted) return;
    const { one, many } = TEXTS[event];
    this.toasts.success(`${NAMES.format(usernames)} ${usernames.length === 1 ? one : many}`);
  }
}
