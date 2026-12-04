import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import type { SprintLeaderboard as Board } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { AuthStore } from '../../../core/auth/auth.store';
import { toastLoadErrors } from '../../../core/api/toast-load-errors';
import { SeasonPicker } from '../../../components/season-picker/season-picker';
import { GameSettingsApiService } from '../../../core/game/game-settings-api.service';
import { GamesApiService } from '../games-api.service';
import { loadGuestSprints } from '../guest-sprints';
import { type Tab, Tabs } from '../../../components/tabs/tabs';
import { LeaderboardTable } from '../leaderboard-table/leaderboard-table';

type Scope = 'me' | 'national' | 'global';

const EMPTY: Readonly<Record<Scope, string>> = {
  me: 'No finished sprints yet.',
  national: 'No times from your country yet. Be the first!',
  global: 'No times yet. Be the first!',
};

@Component({
  selector: 'app-sprint-leaderboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, LeaderboardTable, SeasonPicker],
  template: `
    <section [class]="styles.root" aria-labelledby="sprint-leaderboard">
      <div [class]="styles.header">
        <h2 id="sprint-leaderboard" [class]="styles.heading">Leaderboard</h2>
        @if (seasons.value(); as all) {
          <app-season-picker
            [seasons]="all"
            [selected]="shownSeason()"
            (selectedChange)="season.set($event)"
          />
        }
      </div>
      <app-tabs label="Leaderboard" [tabs]="tabs()" [(selected)]="scope" />
      <div role="tabpanel" [attr.aria-labelledby]="'tab-' + scope()">
        @if (scope() === 'national' && !country()) {
          <p [class]="styles.muted">We couldn't tell which country you're playing from.</p>
        } @else if (seasons.error() || board.error()) {
          <p [class]="styles.muted">The leaderboard couldn't load.</p>
        } @else if (board.isLoading() || seasons.isLoading()) {
          <span [class]="loading" role="status" aria-label="Loading the leaderboard"></span>
        } @else if (board.hasValue()) {
          <app-leaderboard-table [board]="board.value()" [empty]="empty()" />
        }
      </div>
      @if (scope() === 'me' && isGuest()) {
        <p [class]="styles.muted">
          Saved in this browser only. Register to get on the leaderboards.
        </p>
      }
    </section>
  `,
})
export class SprintLeaderboard {
  private readonly api = inject(GamesApiService);
  private readonly auth = inject(AuthStore);
  private readonly gameSettings = inject(GameSettingsApiService);

  protected readonly scope = signal<string>('global');
  protected readonly isGuest = this.auth.isGuest;
  protected readonly country = computed(() => this.auth.user()?.country ?? null);
  protected readonly tabs = computed((): Tab[] => [
    { id: 'me', label: 'Me' },
    { id: 'national', label: this.country() ? `National (${this.country()})` : 'National' },
    { id: 'global', label: 'Global' },
  ]);
  protected readonly empty = computed(() => EMPTY[this.scope() as Scope] ?? EMPTY.global);

  protected readonly seasons = resource({ loader: () => this.gameSettings.sprintSeasons() });
  // null: the current season
  protected readonly season = signal<number | null>(null);
  protected readonly shownSeason = computed(() => {
    const all = this.seasons.value();
    return this.season() ?? all?.[0]?.id ?? null;
  });

  protected readonly board = resource({
    params: () => {
      const season = this.shownSeason();
      return season === null ? undefined : { scope: this.scope(), season };
    },
    loader: ({ params }) => this.load(params.scope, params.season),
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    header: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
    heading: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    toastLoadErrors(this.seasons, 'The seasons');
    toastLoadErrors(this.board, 'The leaderboard');
  }

  private load(scope: string, season: number): Promise<Board> {
    if (scope === 'global' || scope === 'national') {
      return this.api.sprintLeaderboard(scope, season);
    }
    if (!this.isGuest()) return this.api.mySprints(season);
    const username = this.auth.user()?.username ?? '';
    const firstSeason = this.seasons.value()?.at(-1)?.id ?? null;
    const entries = loadGuestSprints(season, firstSeason).map((sprint, index) => ({
      ...sprint,
      rank: index + 1,
      username,
      avatarUrl: null,
      replayGameId: null,
    }));
    return Promise.resolve({ entries, you: null });
  }
}
