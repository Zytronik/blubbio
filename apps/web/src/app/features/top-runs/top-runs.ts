import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Ms } from '@blubbio/game';
import type { SoloLeaderboardEntry, SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { loaded } from '../../core/api/loaded';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { timeAgo } from '../../core/dates/time-ago';
import { formatResult } from '../../core/game/format-result';
import { soloStandings } from '../../core/game/solo-standings';
import type { PerformanceTime } from '../../core/time/performance-time';
import { PlayerName } from '../player-name/player-name';
import { TryAgain } from '../../ui/try-again/try-again';
import { TextSelect } from './ui/text-select/text-select';

const TOP = 10;
const NOT_LOADED = Array.from({ length: TOP }, () => null);
const PAGE_ARRIVES_MS = 580;
const BETWEEN_ROWS_MS = 45;

const arriving = css.raw({ animationStyle: 'glideRight' });
const LEVEL = css(arriving, { '--depth': '12%' });

const DEPTHS = [
  css(arriving, { stagePs: 0, '--depth': '36%' }),
  css(arriving, { stagePs: { base: 3, _wide: 6 }, '--depth': '33%' }),
  css(arriving, { stagePs: { base: 6, _wide: 12 }, '--depth': '29%' }),
  css(arriving, { stagePs: { base: 9, _wide: 18 }, '--depth': '26%' }),
  css(arriving, { stagePs: { base: 12, _wide: 24 }, '--depth': '22%' }),
  css(arriving, { stagePs: { base: 15, _wide: 30 }, '--depth': '19%' }),
  css(arriving, { stagePs: { base: 18, _wide: 36 }, '--depth': '16%' }),
  css(arriving, { stagePs: { base: 21, _wide: 42 }, '--depth': '13%' }),
  css(arriving, { stagePs: { base: 24, _wide: 48 }, '--depth': '10%' }),
];
const DEEPEST = css(arriving, { stagePs: { base: 27, _wide: 54 }, '--depth': '7%' });

const detail = css.raw({
  textStyle: 'galaxy.detail',
  color: '[var(--quiet)]',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
});

const runs = css.raw({
  display: 'flex',
  flexDir: 'column',
  stageGap: 6,
  flex: { _wide: '1' },
  minH: '0',
  containerType: { _wide: 'size' },
});

const row = css.raw({
  display: 'grid',
  gridTemplateColumns: 'minmax(1.6em, auto) minmax(0, 1fr)',
  gridAutoFlow: 'column',
  gridAutoColumns: 'auto',
  alignItems: 'center',
  gap: { base: '8', _wide: '12' },
  minH: { base: 'run', _wide: '[var(--run)]' },
  flexShrink: '0',
  px: { base: '12', _wide: '16' },
  rounded: 'full',
  textStyle: 'galaxy.row',
  '--quiet': '{colors.fg.muted}',
});

const podiumRow = css.raw(row, { px: { base: '4', _wide: '16' } });

const medal = css.raw({
  display: 'grid',
  placeItems: 'center',
  w: 'iconLg',
  maxW: { _wide: '[var(--run)]' },
  h: 'iconLg',
  maxH: { _wide: '[var(--run)]' },
  rounded: 'full',
});
const MEDALS = [
  css(medal, { bg: 'medal.gold' }),
  css(medal, { bg: 'medal.silver' }),
  css(medal, { bg: 'medal.bronze' }),
];
const NO_MEDAL = css(medal);

@Component({
  selector: 'app-top-runs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, NgTemplateOutlet, PlayerName, RouterLink, TextSelect, TryAgain],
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
    } @else if (entries()?.length === 0) {
      <p [class]="styles.note">{{ standings.empty() }}</p>
    } @else {
      @if (!entries()) {
        <span [class]="styles.hidden" role="status" aria-label="Loading the leaderboard"></span>
      }
      <div [class]="belowTheList() ? styles.topTenAndYou : styles.topTen">
        <ol
          role="list"
          aria-labelledby="top-runs"
          [attr.aria-busy]="!entries() || null"
          [class]="styles.list"
        >
          @for (entry of rows(); track $index) {
            <li [class]="depthOf($index)" [style.--after]="arrival($index)">
              @if (entry) {
                <ng-container
                  [ngTemplateOutlet]="run"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              } @else {
                <div [class]="styles.run"></div>
              }
            </li>
          }
        </ol>
        @if (belowTheList(); as you) {
          <div [class]="depthOf(rows().length)" [style.--after]="arrival(rows().length)">
            <ng-container [ngTemplateOutlet]="run" [ngTemplateOutletContext]="{ $implicit: you }" />
          </div>
        }
      </div>
    }
    <ng-template #run let-entry>
      <div [attr.aria-current]="isYou(entry) || null" [class]="styleOf(entry)">
        <span [class]="placeOf(entry)">{{ entry.rank }}</span>
        <app-player-name [username]="entry.username" [class]="styles.name" />
        <span [class]="styles.detail">{{ entry.shotsPerSecond.toFixed(2) }} bps</span>
        <time [attr.datetime]="entry.achievedAt" [class]="styles.date">{{ ago(entry) }}</time>
        <span [class]="styles.time">{{ time(entry) }}</span>
        @if (entry.replayGameId; as gameId) {
          <a
            appMenuSound
            [routerLink]="['/replays', gameId]"
            [attr.aria-label]="'Watch ' + entry.username + ', ' + time(entry)"
            [class]="styles.watch"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.icon">
              <circle cx="12" cy="12" r="10.5" />
              <path d="M9.8 7.8v8.4l6.6-4.2z" [class]="styles.triangle" />
            </svg>
          </a>
        } @else {
          <span [class]="styles.noReplay"><span [class]="styles.hidden">no replay</span></span>
        }
      </div>
    </ng-template>
  `,
})
export class TopRuns {
  readonly mode = input.required<SoloMode>();
  readonly heading = input.required<string>();
  readonly look = input<'sinking' | 'podium'>('sinking');

  private readonly auth = inject(AuthStore);

  protected readonly standings = soloStandings(this.mode);
  protected readonly seasons = computed(() =>
    (this.standings.allSeasons() ?? []).map(({ id, name }) => ({ id, label: name })),
  );
  protected readonly failed = computed(() => {
    const { seasons, board } = this.standings;
    return seasons.error() ? seasons : board.error() ? board : null;
  });
  private readonly shown = computed(() => loaded(this.standings.board));
  protected readonly entries = computed(() => this.shown()?.entries.slice(0, TOP));
  private readonly arrived = linkedSignal<boolean, boolean>({
    source: () => this.shown() !== undefined,
    computation: (isShown, before) => isShown || before?.value === true,
  });
  protected readonly switching = computed(() => this.arrived() && this.standings.board.isLoading());
  protected readonly rows = computed(() => this.entries() ?? NOT_LOADED);
  protected readonly belowTheList = computed(
    () =>
      this.shown()?.you ??
      this.shown()
        ?.entries.slice(TOP)
        .find((entry) => this.isYou(entry)),
  );

  private readonly openedAt: PerformanceTime = performance.now();
  private readonly firstArrival = computed<Ms>(() => {
    this.standings.scope();
    this.standings.season();
    this.failed();
    return Math.max(0, PAGE_ARRIVES_MS - (performance.now() - this.openedAt));
  });

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      stageGap: 6,
    }),
    head: css({
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '8',
      flexShrink: '0',
      stagePb: 6,
      color: 'fg.muted',
      textStyle: 'galaxy.label',
      animationStyle: 'rise',
      after: PAGE_ARRIVES_MS,
    }),
    choices: css({ display: 'flex', alignItems: 'center', gap: '8' }),
    heading: css({ textStyle: 'galaxy.section', color: 'fg.default', flexGrow: '1' }),
    note: css({ textStyle: 'galaxy.label', animationStyle: 'rise' }),
    topTen: css(runs, { '--run': 'token(sizes.runOfTen)' }),
    topTenAndYou: css(runs, { '--run': 'token(sizes.runOfEleven)' }),
    list: css({
      display: 'flex',
      flexDir: 'column',
      stageGap: 6,
      minH: '0',
      overflowY: { _wide: 'auto' },
      pos: 'relative',
      start: { _wide: '-48' },
      w: { _wide: '[calc(100% + 48px)]' },
      ps: { _wide: '48' },
      scrollbarWidth: 'thin',
      scrollbarColor: '[{colors.sky.line} transparent]',
    }),
    run: css(row, { layerStyle: 'run' }),
    you: css(row, { layerStyle: 'yourRun' }),
    onPodium: css(podiumRow),
    youOnPodium: css(podiumRow, {
      bg: 'fg.default',
      color: 'bg.canvas',
      '--quiet': '{colors.bg.canvas}',
      '--colors-accent-focus': '{colors.bg.canvas}',
    }),
    name: css({ minW: '0' }),
    time: css({ textAlign: 'end', fontVariantNumeric: 'tabular-nums' }),
    detail: css(detail),
    date: css(detail, {
      display: { base: 'none', _roomyList: 'block' },
      stageW: 96,
      textAlign: 'end',
    }),
    watch: css({
      display: 'grid',
      placeItems: 'center',
      justifySelf: 'end',
      pos: 'relative',
      rounded: 'full',
      color: '[var(--quiet)]',
      _before: {
        content: '""',
        pos: 'absolute',
        insetX: '-8',
        insetY: { base: '-8', _wide: '0' },
      },
      _hover: { color: 'inherit' },
    }),
    hidden: css({ srOnly: true }),
    icon: css({
      w: '24',
      h: '24',
      maxH: { _wide: '[var(--run)]' },
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 'thick',
      strokeLinejoin: 'round',
    }),
    triangle: css({ fill: 'currentColor' }),
    noReplay: css({ w: '24' }),
  };

  protected arrival(place: number): string {
    return `${this.firstArrival() + place * BETWEEN_ROWS_MS}ms`;
  }

  protected depthOf(index: number): string {
    return this.look() === 'podium' ? LEVEL : (DEPTHS[index] ?? DEEPEST);
  }

  protected styleOf(entry: SoloLeaderboardEntry): string {
    const { run, you, onPodium, youOnPodium } = this.styles;
    if (this.look() === 'podium') return this.isYou(entry) ? youOnPodium : onPodium;
    return this.isYou(entry) ? you : run;
  }

  protected placeOf({ rank }: SoloLeaderboardEntry): string | null {
    return this.look() === 'podium' ? (MEDALS[rank - 1] ?? NO_MEDAL) : null;
  }

  protected isYou({ username }: SoloLeaderboardEntry): boolean {
    return this.standings.scope() !== 'me' && username === this.auth.user()?.username;
  }

  protected ago({ achievedAt }: SoloLeaderboardEntry): string {
    return timeAgo(achievedAt, Date.now());
  }

  protected time({ result }: SoloLeaderboardEntry): string {
    return formatResult(this.mode(), result);
  }
}
