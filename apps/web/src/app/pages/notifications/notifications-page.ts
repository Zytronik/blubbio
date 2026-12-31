import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import type { FriendNoticeKind, IsoTime } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { NOTICES_AT_A_TIME, NoticesStore } from '../../core/channel/notices.store';
import { timeAgo } from '../../core/dates/time-ago';
import { Galaxy } from '../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES, PAGE_TITLE } from '../../core/galaxy/galaxy-page';
import { FADING_WHERE_IT_IS, leavesWhereItIs } from '../../core/galaxy/scrolling-page';
import { arrivals } from '../../core/motion/arrivals';
import { WayBack, previousPage } from '../../core/navigation/way-back';
import { flag, whilePending } from '../../core/pending/pending';
import { FriendAnswer } from '../../features/friend-answer/friend-answer';
import { PinnedBack } from '../../features/pinned-back/pinned-back';
import { PlayerName } from '../../features/player-name/player-name';
import { FormButton } from '../../ui/form-button/form-button';
import { TryAgain } from '../../ui/try-again/try-again';

const TEXTS: Readonly<Record<FriendNoticeKind, string>> = {
  'friend:requested': 'sent you a friend request',
  'friend:accepted': 'accepted your friend request',
};

const row = css.raw({
  display: 'flex',
  flexWrap: { base: 'wrap', _wide: 'nowrap' },
  alignItems: 'center',
  columnGap: { base: '12', _wide: '16' },
  rowGap: '12',
  minH: '[max(64px, calc(var(--stage) * 72))]',
  py: '8',
  ps: '12',
  pe: { base: '16', _wide: '24' },
  rounded: 'mode',
  animationStyle: 'rise',
});

@Component({
  selector: 'app-notifications-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, FriendAnswer, PinnedBack, PlayerName, TryAgain],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.fadingOut',
  },
  template: `
    <main [class]="styles.stage">
      <header [class]="styles.header">
        <p [class]="styles.overline">Incoming signals</p>
        <h1 [class]="styles.title">notifications</h1>
      </header>
      <div [class]="styles.content">
        @if (!auth.hasAccount()) {
          <p [class]="styles.message">Guests get no notifications. Register to add friends.</p>
        } @else if (store.overview()) {
          @if (shown().length) {
            <ul role="list" aria-label="Notifications" [class]="styles.list">
              @for (notice of shown(); track notice.key; let index = $index) {
                <li
                  #row
                  tabindex="-1"
                  [attr.data-paper]="notice.isNew ? '' : null"
                  [class]="notice.isNew ? styles.newRow : styles.row"
                  [style.--after]="arrival(index % atATime)"
                >
                  <app-player-name
                    [username]="notice.player.username"
                    [avatarUrl]="notice.player.avatarUrl"
                    picture="start"
                    pictureSize="badge"
                    [class]="styles.name"
                  >
                    <span [class]="styles.text">{{ texts[notice.kind] }}</span>
                  </app-player-name>
                  @if (notice.kind === 'friend:requested') {
                    <app-friend-answer
                      [username]="notice.player.username"
                      [class]="styles.answer"
                    />
                  }
                  <span [class]="styles.when">
                    @if (notice.isNew) {
                      <span [class]="styles.new">New</span>
                    }
                    <time [attr.datetime]="notice.at">{{ notice.ago }}</time>
                  </span>
                </li>
              }
            </ul>
            @if (hasMore()) {
              <div [class]="styles.more">
                <button type="button" appButton tone="secondary" size="sm" (click)="showMore()">
                  Show more
                </button>
              </div>
            }
          } @else {
            <div [class]="styles.message">
              <h2 [class]="styles.nothing">Nothing yet</h2>
              <p>Friend requests and their answers show up here.</p>
            </div>
          }
        } @else if (store.failed()) {
          <p role="alert" [class]="styles.message">
            Your notifications didn't load.
            <app-try-again [pending]="retrying()" (retry)="retry()" />
          </p>
        } @else {
          <span
            role="status"
            aria-label="Loading your notifications"
            [class]="styles.hidden"
          ></span>
          <div aria-hidden="true" [class]="styles.list">
            @for (row of rowsToCome; track row) {
              <div [class]="styles.toCome"></div>
            }
          </div>
        }
      </div>
      <app-pinned-back [path]="back" />
    </main>
  `,
})
export class NotificationsPage {
  protected readonly auth = inject(AuthStore);
  protected readonly store = inject(NoticesStore);
  private readonly lastLooked = signal<IsoTime | null>(null);

  protected readonly back = inject(WayBack).from(previousPage(), 'notifications');
  protected readonly notices = computed(() => {
    const since = this.lastLooked();
    return (this.store.overview()?.notices ?? []).map((notice) => ({
      ...notice,
      key: notice.kind + notice.player.id,
      ago: timeAgo(notice.at, Date.now()),
      isNew: since !== null && notice.at > since,
    }));
  });
  protected readonly atATime = NOTICES_AT_A_TIME;
  protected readonly shown = computed(() => this.notices().slice(0, this.store.count()));
  protected readonly hasMore = computed(() => this.notices().length > this.store.count());
  private readonly rows = viewChildren<ElementRef<HTMLElement>>('row');
  private readonly injector = inject(Injector);
  protected readonly rowsToCome = Array.from({ length: NOTICES_AT_A_TIME }, (_, index) => index);
  private readonly known = computed(() => this.store.overview() !== null);
  protected readonly arrival = arrivals(() => [this.known(), this.store.count()]);
  protected readonly retrying = signal(false);
  protected readonly texts = TEXTS;

  protected readonly styles = {
    page: cx(GALAXY_PAGE_STYLES.page, css({ '--planet': '{colors.mode.notifications}' })),
    fadingOut: FADING_WHERE_IT_IS,
    header: css(PAGE_TITLE, {
      insetBlockStart: { _wide: 'modeTitleTop' },
      transform: { _wide: 'rotate(-5deg)' },
    }),
    overline: css({ textStyle: 'galaxy.overline', layerStyle: 'muted' }),
    title: css({ textStyle: 'galaxy.page', layerStyle: 'planetTitle' }),
    stage: css({
      pos: 'relative',
      stageW: { base: 390, _wide: 1440 },
      maxW: 'full',
      minH: { base: 'screen', _wide: 'stage' },
      stagePt: { base: 262, _wide: 214 },
      stagePb: { base: 40, _wide: 100 },
      px: { base: '20', _wide: '0' },
      stagePs: { _wide: 640 },
      stagePe: { _wide: 60 },
    }),
    content: css({
      display: 'flex',
      flexDir: 'column',
      gap: '20',
    }),
    message: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-start',
      gap: '12',
      textStyle: 'galaxy.lead',
      animationStyle: 'rise',
      after: 400,
    }),
    nothing: css({ textStyle: 'galaxy.section' }),
    hidden: css({ srOnly: true }),
    list: css({ display: 'flex', flexDir: 'column', stageGap: 14 }),
    row: css(row, { bg: 'bg.surface' }),
    newRow: css(row, {
      layerStyle: 'planetPop',
      '--pop': 'var(--planet)',
    }),
    toCome: css(row, { bg: 'bg.surface', opacity: 'haze' }),
    name: css({ flex: '1', minW: '0', textStyle: 'galaxy.row' }),
    text: css({ textStyle: 'galaxy.detail', layerStyle: 'muted' }),
    answer: css({
      order: { base: '1', _wide: '0' },
      flexBasis: { base: 'full', _wide: 'auto' },
      _empty: { display: 'none' },
    }),
    when: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-end',
      textStyle: 'galaxy.detail',
      layerStyle: 'muted',
      whiteSpace: 'nowrap',
    }),
    new: css({ color: 'accent.default', fontWeight: 'extrabold' }),
    more: css({
      display: 'flex',
      justifyContent: 'center',
      animationStyle: 'rise',
      after: 900,
    }),
  };

  constructor() {
    inject(Galaxy).showWhileOpen('notifications');
    leavesWhereItIs();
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

  protected showMore(): void {
    const firstNew = this.store.count();
    this.store.showMore();
    afterNextRender(() => this.rows()[firstNew]?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }

  protected retry(): Promise<void> {
    return whilePending(flag(this.retrying), () => this.store.load());
  }
}
