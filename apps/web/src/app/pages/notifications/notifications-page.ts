import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import type { IsoTime, FriendNoticeKind } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem, spinner } from 'styled-system/recipes';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { NoticesStore } from '../../core/channel/notices.store';
import { timeAgo } from '../../core/dates/time-ago';
import { FriendAnswer } from '../../features/friend-answer/friend-answer';
import { PlayerName } from '../../features/player-name/player-name';
import { Screen } from '../../ui/screen/screen';

const TEXTS: Readonly<Record<FriendNoticeKind, string>> = {
  'friend:requested': 'sent you a friend request',
  'friend:accepted': 'accepted your friend request',
};

@Component({
  selector: 'app-notifications-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FriendAnswer, PlayerName, Screen],
  template: `
    <app-screen title="Notifications" back="/">
      @if (!auth.hasAccount()) {
        <p [class]="styles.muted">Guests get no notifications. Register to add friends.</p>
      } @else if (store.overview()) {
        @for (notice of notices(); track notice.key) {
          <div [class]="styles.item">
            @if (notice.kind === 'message') {
              <span [class]="styles.message">
                <span [class]="styles.name">The blubb.io team</span>
                <span [class]="styles.text">{{ notice.text }}</span>
              </span>
            } @else {
              <app-player-name
                [username]="notice.player.username"
                [avatarUrl]="notice.player.avatarUrl"
                picture="start"
                [class]="styles.name"
              >
                <span [class]="styles.text">{{ texts[notice.kind] }}</span>
              </app-player-name>
            }
            <span [class]="styles.end">
              @if (notice.kind === 'friend:requested') {
                <app-friend-answer [username]="notice.player.username" />
              }
              @if (notice.isNew) {
                <span [class]="styles.new">New</span>
              }
              <span [class]="styles.muted">{{ notice.ago }}</span>
            </span>
          </div>
        } @empty {
          <p [class]="styles.muted">
            No notifications yet. Friend requests, their answers and messages from the blubb.io team
            show up here.
          </p>
        }
      } @else if (store.failed()) {
        <p role="alert" [class]="styles.muted">Your notifications couldn't load.</p>
      } @else {
        <span [class]="loading" role="status" aria-label="Loading your notifications"></span>
      }
    </app-screen>
  `,
})
export class NotificationsPage {
  protected readonly auth = inject(AuthStore);
  protected readonly store = inject(NoticesStore);
  private readonly lastLooked = signal<IsoTime | null>(null);

  protected readonly notices = computed(() => {
    const since = this.lastLooked();
    return (this.store.overview()?.notices ?? []).map((notice) => ({
      ...notice,
      key: notice.kind + (notice.kind === 'message' ? notice.id : notice.player.id),
      ago: timeAgo(notice.at, Date.now()),
      isNew: since !== null && notice.at > since,
    }));
  });
  protected readonly texts = TEXTS;
  protected readonly loading = spinner();
  protected readonly styles = {
    item: listItem({ layout: 'wrap' }),
    message: css({ display: 'flex', flexDir: 'column', flex: '1', minW: '0' }),
    end: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    name: css({ textStyle: 'body.label' }),
    text: css({
      textStyle: 'body.default',
      fontWeight: 'normal',
      letterSpacing: 'normal',
      textTransform: 'none',
    }),
    new: css({ textStyle: 'body.label', color: 'accent.default' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  constructor() {
    void this.store.load();
    void inject(FriendsStore).load();
    effect(() => {
      const overview = this.store.overview();
      const unread = this.store.unread();
      if (overview === null) return;
      untracked(() => {
        this.lastLooked.update((since) => since ?? overview.readAt);
        if (unread > 0 && !document.hidden) void this.store.read();
      });
    });
  }
}
