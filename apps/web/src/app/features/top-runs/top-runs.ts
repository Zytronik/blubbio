import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { SoloLeaderboardEntry, SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { lastLoaded } from '../../core/api/last-loaded';
import { AuthStore } from '../../core/auth/auth.store';
import { timeAgo } from '../../core/dates/time-ago';
import { formatResult } from '../../core/game/format-result';
import { soloStandings } from '../../core/game/solo-standings';
import { arrivals } from '../../core/motion/arrivals';
import { PlayerName } from '../player-name/player-name';
import { Ball } from '../../ui/ball/ball';
import { TextSelect } from '../../ui/text-select/text-select';
import { TryAgain } from '../../ui/try-again/try-again';
import { WatchLink } from './ui/watch-link/watch-link';
import { LEADERBOARD, LOOKS, detail } from './looks';

const TOP = 10;
const NOT_LOADED = Array.from({ length: TOP }, () => null);

interface Details {
  detail: string;
  bubbles: string;
}

function pace({ shotsPerSecond }: SoloLeaderboardEntry): Details {
  return { detail: `${shotsPerSecond.toFixed(2)} bps`, bubbles: '' };
}

const DETAILS: Readonly<Record<SoloMode, (entry: SoloLeaderboardEntry) => Details>> = {
  sprint: pace,
  survival: pace,
  highscore: ({ maxCombo, bubblesCleared }) => ({
    detail: maxCombo ? `combo ${maxCombo}` : '',
    bubbles: bubblesCleared ? `${bubblesCleared} bubbles` : '',
  }),
};

@Component({
  selector: 'app-top-runs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, NgTemplateOutlet, PlayerName, TextSelect, TryAgain, WatchLink],
  host: {
    role: 'region',
    'aria-labelledby': 'top-runs',
    '[class]': 'styles.root',
    '[style.--after]': 'arrival(0)',
  },
  template: `
    <div [class]="styles.head">
      <h2 id="top-runs" [class]="styles.heading">{{ heading() }}</h2>
      <div [class]="styles.choices">
        <app-text-select
          label="Players"
          [options]="standings.scopes()"
          [pending]="switching()"
          [(selected)]="standings.scope"
        />
        @if (standings.shownSeason(); as season) {
          <span aria-hidden="true">·</span>
          <app-text-select
            label="Season"
            [options]="seasons()"
            [pending]="switching()"
            [selected]="season"
            (selectedChange)="standings.season.set($event)"
          />
        }
      </div>
    </div>
    @if (standings.onlyInThisBrowser(); as hint) {
      <p [class]="styles.note">{{ hint }}</p>
    }
    @if (standings.countryUnknown(); as hint) {
      <p [class]="styles.note">{{ hint }}</p>
    } @else if (failed(); as source) {
      <p role="alert" [class]="styles.note">
        The leaderboard didn't load ·
        <app-try-again [pending]="source.isLoading()" (retry)="source.reload()" />
      </p>
    } @else if (entries()?.length === 0 && !switching()) {
      <p [class]="styles.note">{{ standings.empty() }}</p>
    } @else {
      @if (!entries() || switching()) {
        <span [class]="styles.hidden" role="status" aria-label="Loading the leaderboard"></span>
      }
      <div [class]="styles.boards">
        @for (board of [shown()]; track board) {
          <div
            [class]="belowTheList() ? shape().boardAndYou : shape().board"
            [attr.data-waiting]="switching() || null"
            [animate.leave]="board ? styles.leaving : ''"
          >
            <ol
              role="list"
              aria-labelledby="top-runs"
              [attr.aria-busy]="!entries() || switching() || null"
              [class]="shape().list"
            >
              @for (entry of rows(); track $index) {
                <li [class]="placeOf($index)" [style.--after]="arrival($index)">
                  @if (entry) {
                    <ng-container
                      [ngTemplateOutlet]="onAPlanet($index) ? planet : run"
                      [ngTemplateOutletContext]="{ $implicit: entry }"
                    />
                  } @else {
                    <div [class]="onAPlanet($index) ? styles.planetToCome : shape().run"></div>
                  }
                </li>
              }
            </ol>
            @if (belowTheList(); as you) {
              <div [class]="shape().otherPlaces" [style.--after]="arrival(rows().length)">
                <ng-container
                  [ngTemplateOutlet]="run"
                  [ngTemplateOutletContext]="{ $implicit: you }"
                />
              </div>
            }
          </div>
        }
      </div>
    }
    <ng-template #run let-entry>
      @let beside = details()(entry);
      <div
        [attr.aria-current]="isYou(entry) || null"
        [class]="isYou(entry) ? shape().you : shape().run"
      >
        <span [class]="medalOf(entry)">{{ entry.rank }}</span>
        <app-player-name [username]="entry.username" [class]="styles.name" />
        @if (beside.bubbles) {
          <span [class]="styles.bubbles">{{ beside.bubbles }}</span>
        }
        <span [class]="styles.detail">{{ beside.detail }}</span>
        <time [attr.datetime]="entry.achievedAt" [class]="styles.date">{{ ago(entry) }}</time>
        <span [class]="styles.result">{{ result(entry) }}</span>
        <app-watch-link
          [gameId]="entry.replayGameId"
          [what]="entry.username + ', ' + result(entry)"
        />
      </div>
    </ng-template>
    <ng-template #planet let-entry>
      @let beside = details()(entry);
      <app-ball underText [class]="isYou(entry) ? styles.yourPlanet : styles.planet" />
      <div [attr.aria-current]="isYou(entry) || null" [class]="styles.onPlanet">
        <span>#{{ entry.rank }}</span>
        <span [class]="styles.score">{{ result(entry) }}</span>
        <app-player-name [username]="entry.username" [class]="styles.planetName" />
        <span [class]="styles.planetBubbles">{{ beside.bubbles }}</span>
        <span [class]="styles.planetDetail">{{ beside.detail }}</span>
        <app-watch-link
          [gameId]="entry.replayGameId"
          [what]="entry.username + ', ' + result(entry)"
        />
      </div>
    </ng-template>
  `,
})
export class TopRuns {
  readonly mode = input.required<SoloMode>();
  readonly heading = input.required<string>();
  readonly look = input<keyof typeof LOOKS>('sinking');

  private readonly auth = inject(AuthStore);

  protected readonly details = computed(() => DETAILS[this.mode()]);

  protected readonly shape = computed(() => LOOKS[this.look()]);
  protected readonly standings = soloStandings(this.mode);
  protected readonly seasons = computed(() =>
    (this.standings.allSeasons() ?? []).map(({ id, name }) => ({ id, label: name })),
  );
  protected readonly failed = computed(() => {
    const { seasons, board } = this.standings;
    return seasons.error() ? seasons : board.error() ? board : null;
  });
  protected readonly shown = lastLoaded(this.standings.board);
  protected readonly entries = computed(() => this.shown()?.entries.slice(0, TOP));
  protected readonly switching = computed(
    () => this.shown() !== undefined && this.standings.board.isLoading(),
  );
  protected readonly rows = computed(() => {
    const entries = this.entries();
    return entries?.length ? entries : NOT_LOADED;
  });
  protected readonly belowTheList = computed(
    () =>
      this.shown()?.you ??
      this.shown()
        ?.entries.slice(TOP)
        .find((entry) => this.isYou(entry)),
  );

  protected readonly arrival = arrivals(() => {
    this.shown();
    this.failed();
  });

  protected readonly styles = {
    ...LEADERBOARD,
    choices: css({ display: 'flex', alignItems: 'center', gap: '8' }),
    planet: css({ gridArea: '1 / 1' }),
    yourPlanet: css({
      gridArea: '1 / 1',
      rounded: 'full',
      layerStyle: 'planetRing',
      '--sizes-hard-shadow': { base: '6px', _wide: 'calc(var(--stage) * 10)' },
      '--planet': '{colors.sky.star}',
    }),
    planetToCome: css({
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'sky.line',
    }),
    onPlanet: css({
      gridArea: '1 / 1',
      pos: 'relative',
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minW: '0',
      color: 'sky.ink',
      '--quiet': '{colors.sky.ink}',
      '--colors-accent-focus': '{colors.sky.ink}',
      textStyle: 'galaxy.label',
      lineHeight: 'tight',
      stageGap: { _roomyList: 2 },
    }),
    score: css({
      textStyle: { base: 'galaxy.row', _wide: 'galaxy.action' },
      fontVariantNumeric: 'tabular-nums',
    }),
    planetName: css({ maxW: '[80%]' }),
    planetBubbles: css(detail, {
      display: { base: 'none', _roomyList: 'block' },
      stagePt: 6,
    }),
    planetDetail: css(detail, { display: { base: 'none', _wide: 'block' } }),
    result: css({ textAlign: 'end', fontVariantNumeric: 'tabular-nums' }),
    detail: css(detail, { minW: { _wide: '[5.2em]' }, textAlign: 'end' }),
    bubbles: css(detail, { display: { base: 'none', _wide: 'block' } }),
    date: css(detail, {
      display: { base: 'none', _roomyList: 'block' },
      stageW: 96,
      textAlign: 'end',
    }),
    boards: css({
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: { _wide: 'minmax(0, 1fr)' },
      flex: { _wide: '1' },
      minH: '0',
    }),
    leaving: css({ animation: 'fadeOut', pointerEvents: 'none' }),
    hidden: css({ srOnly: true }),
  };

  protected placeOf(index: number): string {
    return this.shape().places[index] ?? this.shape().otherPlaces;
  }

  protected onAPlanet(index: number): boolean {
    return index < this.shape().planets;
  }

  protected medalOf({ rank }: SoloLeaderboardEntry): string {
    return this.shape().medals[rank - 1] ?? this.shape().noMedal;
  }

  protected isYou({ username }: SoloLeaderboardEntry): boolean {
    return this.standings.scope() !== 'me' && username === this.auth.user()?.username;
  }

  protected ago({ achievedAt }: SoloLeaderboardEntry): string {
    return timeAgo(achievedAt, Date.now());
  }

  protected result({ result }: SoloLeaderboardEntry): string {
    return formatResult(this.mode(), result);
  }
}
