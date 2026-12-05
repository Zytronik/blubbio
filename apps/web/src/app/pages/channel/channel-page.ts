import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import type { NewsItem } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, link, listItem, spinner } from 'styled-system/recipes';
import { Avatar } from '../../components/avatar/avatar';
import { FriendButton } from '../../components/friend-button/friend-button';
import { PlayerName } from '../../components/player-name/player-name';
import { Screen } from '../../components/screen/screen';
import { keepFresh, liveResource } from '../../core/api/live';
import { AuthStore } from '../../core/auth/auth.store';
import { ChannelApiService } from '../../core/channel/channel-api.service';
import { FriendsStore } from '../../core/channel/friends.store';
import { formatResult } from '../../core/game/format-result';
import { GAME_MODE_NAMES, VARIANT_NAMES } from '../../core/game/mode-names';
import { FriendRow } from './friend-row/friend-row';

const SEARCH_DELAY_MS = 300;
const COUNT = new Intl.NumberFormat('en');
const AGO = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

function hours(ms: number): string {
  return `${COUNT.format(Math.floor(ms / 3_600_000))} h`;
}

// `3 minutes ago`, `yesterday`
function ago(iso: string): string {
  const minutes = Math.round((Date.parse(iso) - Date.now()) / 60_000);
  if (Math.abs(minutes) < 60) return AGO.format(minutes, 'minute');
  const hoursAgo = Math.round(minutes / 60);
  return Math.abs(hoursAgo) < 24
    ? AGO.format(hoursAgo, 'hour')
    : AGO.format(Math.round(hoursAgo / 24), 'day');
}

function newsText({ mode, variant, rank, result }: NewsItem): string {
  const board =
    variant === 'standard'
      ? GAME_MODE_NAMES[mode]
      : `${GAME_MODE_NAMES[mode]} ${VARIANT_NAMES[variant]}`;
  return `reached #${rank} in ${board} with ${formatResult(mode, result)}`;
}

// What's going on: who's on, the newest top results, finding players, and friends with what
// they're doing (watch their solo game, join their room).
@Component({
  selector: 'app-channel-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Avatar, FriendButton, FriendRow, PlayerName],
  template: `
    <app-screen title="Channel" back="/">
      <section aria-label="Stats" [class]="styles.stats">
        @if (stats.hasValue()) {
          @for (stat of tiles(); track stat.label) {
            <div [class]="styles.stat">
              <span [class]="styles.value">{{ stat.value }}</span>
              <span [class]="styles.muted">{{ stat.label }}</span>
            </div>
          }
        } @else if (stats.error()) {
          <p [class]="styles.muted">The stats couldn't load.</p>
        } @else {
          <span [class]="loading" role="status" aria-label="Loading the stats"></span>
        }
      </section>

      <section [class]="styles.section" aria-labelledby="channel-friends">
        <h2 id="channel-friends" [class]="styles.heading">Friends</h2>
        @if (auth.hasAccount()) {
          @if (friends.overview(); as overview) {
            @for (request of overview.incoming; track request.id) {
              <div [class]="styles.item">
                <span [class]="styles.who">
                  <app-avatar [url]="request.avatarUrl" />
                  <app-player-name [username]="request.username" />
                  <span [class]="styles.muted">wants to be friends</span>
                </span>
                <span [class]="styles.actions">
                  <app-friend-button [username]="request.username" />
                  <button
                    type="button"
                    [class]="styles.textButton"
                    (click)="decline(request.username)"
                  >
                    Decline
                  </button>
                </span>
              </div>
            }
            @for (friend of overview.friends; track friend.id) {
              <app-friend-row [friend]="friend" />
            } @empty {
              <p [class]="styles.muted">No friends yet. Find players below and add them.</p>
            }
            @for (request of overview.outgoing; track request.id) {
              <div [class]="styles.item">
                <span [class]="styles.who">
                  <app-avatar [url]="request.avatarUrl" />
                  <app-player-name [username]="request.username" />
                  <span [class]="styles.muted">hasn't answered yet</span>
                </span>
                <app-friend-button [username]="request.username" />
              </div>
            }
          } @else {
            <span [class]="loading" role="status" aria-label="Loading your friends"></span>
          }
        } @else {
          <p [class]="styles.muted">
            Guests have no friends list. Register to add friends and see what they're up to.
          </p>
        }
      </section>

      <section [class]="styles.section" aria-labelledby="channel-search">
        <h2 id="channel-search" [class]="styles.heading">Find players</h2>
        <input
          #query
          type="search"
          placeholder="Search by name"
          aria-label="Search players by name"
          [class]="styles.search"
          (input)="search(query.value)"
        />
        @if (results.hasValue()) {
          @for (player of results.value(); track player.id) {
            <div [class]="styles.item">
              <span [class]="styles.who">
                <app-avatar [url]="player.avatarUrl" />
                <app-player-name [username]="player.username" />
              </span>
              @if (auth.hasAccount() && player.username !== auth.user()?.username) {
                <app-friend-button [username]="player.username" />
              }
            </div>
          } @empty {
            <p [class]="styles.muted">No player found.</p>
          }
        }
      </section>

      <section [class]="styles.section" aria-labelledby="channel-news">
        <h2 id="channel-news" [class]="styles.heading">News</h2>
        @if (news.hasValue()) {
          @for (item of news.value(); track item.id) {
            <div [class]="styles.item">
              <span [class]="styles.who">
                <app-avatar [url]="item.avatarUrl" />
                <span>
                  <app-player-name [username]="item.username" [class]="styles.name" />
                  {{ newsText(item) }}
                </span>
              </span>
              <span [class]="styles.muted">{{ ago(item.at) }}</span>
            </div>
          } @empty {
            <p [class]="styles.muted">No news yet. A top 10 result shows up here.</p>
          }
        } @else if (news.error()) {
          <p [class]="styles.muted">The news couldn't load.</p>
        } @else {
          <span [class]="loading" role="status" aria-label="Loading the news"></span>
        }
      </section>
    </app-screen>
  `,
})
export class ChannelPage {
  private readonly api = inject(ChannelApiService);
  protected readonly auth = inject(AuthStore);
  protected readonly friends = inject(FriendsStore);

  protected readonly stats = liveResource(() => this.api.stats());
  protected readonly news = liveResource(() => this.api.news());
  private readonly query = signal('');
  protected readonly results = resource({
    params: () => this.query() || undefined,
    loader: ({ params }) => this.api.searchPlayers(params),
  });

  protected readonly tiles = computed(() => {
    if (!this.stats.hasValue()) return [];
    const now = this.stats.value();
    return [
      { value: COUNT.format(now.online), label: 'Online' },
      { value: COUNT.format(now.playing), label: 'Playing' },
      { value: COUNT.format(now.registeredPlayers), label: 'Registered players' },
      { value: COUNT.format(now.gamesPlayed), label: 'Games played' },
      { value: hours(now.playtimeMs), label: 'Played in all' },
    ];
  });
  protected readonly ago = ago;
  protected readonly newsText = newsText;
  protected readonly loading = spinner();
  protected readonly styles = {
    stats: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    stat: css({
      flex: '1',
      display: 'flex',
      flexDir: 'column',
      gap: 'field',
      py: '12',
      px: '16',
      bg: 'bg.surface',
      rounded: 'md',
    }),
    value: css({ textStyle: 'heading.sub' }),
    section: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    heading: css({ textStyle: 'heading.sub' }),
    item: listItem({ layout: 'wrap' }),
    who: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'field' }),
    actions: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    name: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    textButton: link(),
    search: inputRecipe(),
  };

  constructor() {
    // What friends are doing changes all the time.
    const { friends } = this;
    keepFresh(() => void friends.load());
  }

  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  protected search(text: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.query.set(text.trim()), SEARCH_DELAY_MS);
  }

  protected decline(username: string): void {
    void this.friends.remove(username, `Request from ${username} turned down.`);
  }
}
