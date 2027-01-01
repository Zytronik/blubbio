import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import type { LeaderboardScope, OwnRankedStanding, RankedLeaderboardEntry } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { lastLoaded } from '../../../../core/api/last-loaded';
import { AuthStore } from '../../../../core/auth/auth.store';
import { COUNTRY_UNKNOWN } from '../../../../core/game/solo-standings';
import { arrivals } from '../../../../core/motion/arrivals';
import { RankedApiService } from '../../../../core/ranked/ranked-api.service';
import { averageApm, averageBps, winRate } from '../../../../core/ranked/ranked-stats';
import { PlayerName } from '../../../../features/player-name/player-name';
import { LEADERBOARD, LOOKS, detail } from '../../../../features/top-runs/looks';
import { Elo } from '../../../../ui/elo/elo';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';
import { RunsToCome, TOP } from '../../../../ui/runs-to-come/runs-to-come';
import { TextSelect } from '../../../../ui/text-select/text-select';
import { TryAgain } from '../../../../ui/try-again/try-again';

type Row = Omit<RankedLeaderboardEntry, 'player'> & { username: string };

const average = css.raw(detail, {
  display: { base: 'none', _roomyList: 'block' },
  textAlign: 'end',
});

@Component({
  selector: 'app-ranked-leaderboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Elo, PlayerName, RankBadge, RunsToCome, TextSelect, TryAgain],
  host: { role: 'region', 'aria-labelledby': 'ranked-board', '[class]': 'styles.root' },
  template: `
    <div [class]="styles.head">
      <h2 id="ranked-board" [class]="styles.heading">Best players</h2>
      <app-text-select
        label="Players"
        [options]="scopes()"
        [pending]="switching()"
        [(selected)]="scope"
      />
    </div>
    @if (countryUnknown(); as hint) {
      <p [class]="styles.note">{{ hint }}</p>
    } @else if (board.error()) {
      <p role="alert" [class]="styles.note">
        The leaderboard didn't load.
        <app-try-again [pending]="board.isLoading()" (retry)="board.reload()" />
      </p>
    } @else if (shown()?.length === 0 && !switching()) {
      <p [class]="styles.note">
        {{ scope() === 'national' ? 'Nobody from your country is' : 'Nobody is' }} ranked yet.
      </p>
    } @else {
      @if (!shown() || switching()) {
        <span [class]="styles.hidden" role="status" aria-label="Loading the leaderboard"></span>
      }
      <div [class]="styles.boards">
        @if (rows().length) {
          <div
            [class]="youBelow() ? look.boardAndYou : look.board"
            [attr.data-waiting]="switching() || null"
          >
            <ol
              role="list"
              aria-labelledby="ranked-board"
              [attr.aria-busy]="switching() || null"
              [class]="look.list"
            >
              @for (row of rows(); track $index) {
                <li [class]="look.otherPlaces" [style.--after]="arrival($index)">
                  <div
                    [attr.aria-current]="isYou(row) || null"
                    [class]="isYou(row) ? look.you : look.run"
                  >
                    <span [class]="look.medals[row.place - 1] ?? look.noMedal">{{
                      row.place
                    }}</span>
                    <app-player-name [username]="row.username" [class]="styles.name" />
                    <span [class]="styles.winRate">
                      {{ winRate(row) }}<span [class]="styles.hidden"> of matches won</span>
                    </span>
                    <span [class]="styles.bps">{{ averageBps(row) }} bps</span>
                    <span [class]="styles.apm">{{ averageApm(row) }} apm</span>
                    <span [class]="styles.star"
                      ><app-rank-badge size="full" [rank]="row.rank"
                    /></span>
                    <app-elo look="row" [of]="row" [class]="styles.rating" />
                  </div>
                </li>
              }
            </ol>
          </div>
        } @else {
          <app-runs-to-come [look]="look" [animate.leave]="styles.leaving" />
        }
      </div>
    }
  `,
})
export class RankedLeaderboard {
  readonly version = input(0);
  readonly standing = input<OwnRankedStanding | null>(null);

  private readonly api = inject(RankedApiService);
  private readonly auth = inject(AuthStore);
  private readonly country = computed(() => this.auth.user()?.country ?? null);

  protected readonly scope = signal<LeaderboardScope>('global');
  protected readonly scopes = computed((): { id: LeaderboardScope; label: string }[] => {
    const country = this.country();
    return [
      { id: 'national', label: country ? `National (${country})` : 'National' },
      { id: 'global', label: 'Global' },
    ];
  });
  protected readonly countryUnknown = computed(() =>
    this.scope() === 'national' && this.country() === null ? COUNTRY_UNKNOWN : null,
  );
  protected readonly board = resource({
    params: () => ({ scope: this.scope(), version: this.version() }),
    loader: ({ params }) => this.api.leaderboard(params.scope),
  });
  protected readonly shown = lastLoaded(this.board);
  protected readonly switching = computed(
    () => this.shown() !== undefined && this.board.isLoading(),
  );
  protected readonly youBelow = computed((): Row | null => {
    const standing = this.standing();
    const username = this.auth.user()?.username;
    if (!standing || !username || !this.shown()) return null;
    const place = this.scope() === 'national' ? standing.nationalPlace : standing.globalPlace;
    return place !== null && place > TOP ? { ...standing, place, username } : null;
  });
  protected readonly rows = computed((): readonly Row[] => {
    const top = this.shown()?.slice(0, TOP) ?? [];
    if (top.length === 0) return [];
    const you = this.youBelow();
    return [
      ...top.map(({ player, ...entry }) => ({ ...entry, username: player.username })),
      ...(you ? [you] : []),
    ];
  });
  protected readonly arrival = arrivals(() => void this.shown());

  protected readonly winRate = winRate;
  protected readonly averageBps = averageBps;
  protected readonly averageApm = averageApm;
  protected readonly look = LOOKS.podium;
  protected readonly styles = {
    ...LEADERBOARD,
    hidden: css({ srOnly: true }),
    winRate: css(detail, { minW: '[2.3em]', textAlign: 'end' }),
    bps: css(average, { minW: '[4.2em]' }),
    apm: css(average, { minW: '[3.4em]' }),
    star: css({ w: '40', h: 'iconLg', maxH: '[var(--run)]' }),
    rating: css({
      minW: '[2.6em]',
      pe: { base: '8', _wide: '0' },
      textAlign: 'end',
      fontVariantNumeric: 'tabular-nums',
    }),
  };

  protected isYou({ username }: Row): boolean {
    return username === this.auth.user()?.username;
  }
}
