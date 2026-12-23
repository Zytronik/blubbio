import { Injectable, effect, inject, untracked } from '@angular/core';
import type { AdminMessage, SocialServerEvents } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ActiveGameService } from '../game/active-game.service';
import { SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { ToastStore } from '../toasts/toast.store';
import { FriendsStore } from './friends.store';
import { NoticesStore } from './notices.store';

type FriendEvent = Exclude<keyof SocialServerEvents, 'admin:message'>;

const NAMES = new Intl.ListFormat('en');

const TEXTS: Readonly<Record<FriendEvent, { one: string; many: string; text: string }>> = {
  'friend:online': {
    one: 'is online',
    many: 'are online',
    text: 'See what your friends play in the Channel.',
  },
  'friend:requested': {
    one: 'wants to be your friend',
    many: 'want to be your friends',
    text: 'Answer in your notifications.',
  },
  'friend:accepted': {
    one: 'accepted your friend request',
    many: 'accepted your friend requests',
    text: "You're friends now.",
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

  constructor() {
    const { socket } = inject(SocketService);
    const { playerId } = inject(AuthStore);
    socket.on('admin:message', (message) => {
      void this.notices.load();
      if (message.priority === 'high') {
        this.showMessage(message);
        return;
      }
      this.heldMessages.push(message);
      this.announceHeldBack();
    });
    socket.on('friend:online', (username) => this.receive('friend:online', username));
    socket.on('connect', () => this.reload());
    socket.on('friend:accepted', (username) => {
      this.reload();
      this.receive('friend:accepted', username);
    });
    socket.on('friend:requested', (username) => {
      this.reload();
      if (this.friends.isNewRequest(username)) this.receive('friend:requested', username);
    });
    effect(() => {
      playerId();
      this.heldBack.clear();
      this.heldMessages.length = 0;
    });
    effect(() => {
      if (!this.activeGame.playing()) untracked(() => this.announceHeldBack());
    });
  }

  private reload(): void {
    void this.friends.load();
    void this.notices.load();
  }

  private receive(event: FriendEvent, username: string): void {
    const usernames = this.heldBack.get(event) ?? new Set();
    this.heldBack.set(event, usernames.add(username));
    this.announceHeldBack();
  }

  private announceHeldBack(): void {
    if (this.activeGame.playing()) return;
    for (const [event, usernames] of this.heldBack) this.announce(event, [...usernames]);
    this.heldBack.clear();
    for (const message of this.heldMessages.splice(0)) this.showMessage(message);
  }

  private showMessage({ title, text, priority }: AdminMessage): void {
    this.toasts.success({ icon: 'message', title, text }, priority);
  }

  private announce(event: FriendEvent, usernames: string[]): void {
    const wanted = this.settings.settings().notifications.friendsOnline;
    if (event === 'friend:online' && !wanted) return;
    const { one, many, text } = TEXTS[event];
    const title = `${NAMES.format(usernames)} ${usernames.length === 1 ? one : many}`;
    this.toasts.success({ icon: 'person', title, text });
  }
}
