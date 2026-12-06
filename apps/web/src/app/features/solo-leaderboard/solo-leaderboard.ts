import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import type { SoloLeaderboard as Board, SoloMode, Variant } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { AuthStore } from '../../core/auth/auth.store';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { GamesApiService } from '../../core/game/games-api.service';
import { loadGuestBests } from '../../core/game/guest-bests';
import { type LeaderboardExtra, LeaderboardTable } from '../leaderboard-table/leaderboard-table';
import { SeasonPicker } from '../../ui/season-picker/season-picker';
import { type Tab, Tabs } from '../../ui/tabs/tabs';

type Scope = 'me' | 'national' | 'global';

const EMPTY: Readonly<Record<SoloMode, Readonly<Record<Scope, string>>>> = {
  sprint: {
    me: 'No finished sprints yet.',
    national: 'No times from your country yet. Be the first!',
    global: 'No times yet. Be the first!',
  },
  highscore: {
    me: 'No finished runs yet.',
    national: 'No scores from your country yet. Be the first!',
    global: 'No scores yet. Be the first!',
  },
  survival: {
    me: 'No survival runs yet.',
    national: 'No runs from your country yet. Be the first!',
    global: 'No runs yet. Be the first!',
  },
};

@Component({
  selector: 'app-solo-leaderboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, LeaderboardTable, SeasonPicker],
  template: `
    <section [class]="styles.root" aria-labelledby="solo-leaderboard">
      <div [class]="styles.header">
        <h2 id="solo-leaderboard" [class]="styles.heading">Leaderboard</h2>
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
          <app-leaderboard-table
            [mode]="mode()"
            [board]="board.value()"
            [empty]="empty()"
            [extras]="extras()"
          />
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
// A solo mode's leaderboards, one per season of a variant
export class SoloLeaderboard {
  readonly mode = input.required<SoloMode>();
  readonly variant = input.required<Variant>();
  readonly extras = input<readonly LeaderboardExtra[]>([]);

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
  protected readonly empty = computed(() => {
    const texts = EMPTY[this.mode()];
    return texts[this.scope() as Scope] ?? texts.global;
  });

  protected readonly seasons = resource({
    params: () => ({ mode: this.mode(), variant: this.variant() }),
    loader: ({ params }) => this.gameSettings.seasons(params.mode, params.variant),
  });
  // null: the current season, again for each variant
  protected readonly season = linkedSignal<unknown, number | null>({
    source: () => [this.mode(), this.variant()],
    computation: () => null,
  });
  protected readonly shownSeason = computed(() => {
    const all = this.seasons.value();
    return this.season() ?? all?.[0]?.id ?? null;
  });

  protected readonly board = resource({
    params: () => {
      const season = this.shownSeason();
      return season === null ? undefined : { mode: this.mode(), scope: this.scope(), season };
    },
    loader: ({ params }) => this.load(params.mode, params.scope, params.season),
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

  private load(mode: SoloMode, scope: string, season: number): Promise<Board> {
    if (scope === 'global' || scope === 'national') {
      return this.api.leaderboard(mode, scope, season);
    }
    if (!this.isGuest()) return this.api.mine(mode, season);
    const username = this.auth.user()?.username ?? '';
    const firstSeason = this.seasons.value()?.at(-1)?.id ?? null;
    const entries = loadGuestBests(mode, season, firstSeason).map((best, index) => ({
      ...best,
      rank: index + 1,
      username,
      avatarUrl: null,
      replayGameId: null,
    }));
    return Promise.resolve({ entries, you: null });
  }
}
