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
import { listItem, spinner } from 'styled-system/recipes';
import { FriendButton } from '../../features/friend-button/friend-button';
import { PlayerName } from '../../features/player-name/player-name';
import { Screen } from '../../ui/screen/screen';
import { keepFresh, liveResource } from '../../core/api/live';
import { AuthStore } from '../../core/auth/auth.store';
import { ChannelApiService } from '../../core/channel/channel-api.service';
import { FriendsStore } from '../../core/channel/friends.store';
import { formatResult } from '../../core/game/format-result';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { timeAgo } from '../../core/dates/time-ago';
import { FriendRow } from './features/friend-row/friend-row';
import { Delay } from '../../core/time/timers';
import { FormButton } from '../../ui/form-button/form-button';
import { FormsModule } from '@angular/forms';
import { FieldControl, FormField } from '../../ui/form-field/form-field';

const SEARCH_DELAY_MS = 300;
const COUNT = new Intl.NumberFormat('en');

function hours(ms: number): string {
  return `${COUNT.format(Math.floor(ms / 3_600_000))} h`;
}

function newsText({ mode, rank, result }: NewsItem): string {
  return `reached #${rank} in ${GAME_MODE_NAMES[mode]} with ${formatResult(mode, result)}`;
}

@Component({
  selector: 'app-channel-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Screen,
    FriendButton,
    FriendRow,
    PlayerName,
    FormButton,
    FormsModule,
    FormField,
    FieldControl,
  ],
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
                <app-player-name
                  [username]="request.username"
                  [avatarUrl]="request.avatarUrl"
                  picture="start"
                  [class]="styles.name"
                >
                  <span [class]="styles.muted">wants to be friends</span>
                </app-player-name>
                <span [class]="styles.actions">
                  <app-friend-button [username]="request.username" />
                  <button
                    type="button"
                    appButton
                    tone="ghost"
                    size="sm"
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
                <app-player-name
                  [username]="request.username"
                  [avatarUrl]="request.avatarUrl"
                  picture="start"
                  [class]="styles.name"
                >
                  <span [class]="styles.muted">hasn't answered yet</span>
                </app-player-name>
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
        <app-form-field label="Search by name">
          <input appFieldControl type="search" ngModel (ngModelChange)="search($event)" />
        </app-form-field>
        @if (results.hasValue()) {
          @for (player of results.value(); track player.id) {
            <div [class]="styles.item">
              <span [class]="styles.who">
                <app-player-name
                  [username]="player.username"
                  [avatarUrl]="player.avatarUrl"
                  picture="start"
                />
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
              <app-player-name
                [username]="item.username"
                [avatarUrl]="item.avatarUrl"
                picture="start"
                [class]="styles.name"
              >
                <span [class]="styles.text">{{ newsText(item) }}</span>
              </app-player-name>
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
  protected ago(iso: string): string {
    return timeAgo(iso, Date.now());
  }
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
    text: css({ textStyle: 'body.default' }),
  };

  constructor() {
    const { friends } = this;
    keepFresh(() => void friends.load());
  }

  private readonly searchDelay = new Delay();

  protected search(text: string): void {
    this.searchDelay.run(SEARCH_DELAY_MS, () => this.query.set(text.trim()));
  }

  protected decline(username: string): void {
    void this.friends.remove(username, `Request from ${username} turned down.`);
  }
}
