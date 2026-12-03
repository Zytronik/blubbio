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
import { errorMessage } from '../../../core/api/error-message';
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
  imports: [Tabs, LeaderboardTable],
  template: `
    <section [class]="styles.root" aria-labelledby="sprint-leaderboard">
      <h2 id="sprint-leaderboard" [class]="styles.heading">Leaderboard</h2>
      <app-tabs label="Leaderboard" [tabs]="tabs()" [(selected)]="scope" />
      <div role="tabpanel" [attr.aria-labelledby]="'tab-' + scope()">
        @if (scope() === 'national' && !country()) {
          <p [class]="styles.muted">We couldn't tell which country you're playing from.</p>
        } @else if (board.isLoading()) {
          <span [class]="loading" role="status" aria-label="Loading the leaderboard"></span>
        } @else if (board.error(); as error) {
          <p [class]="styles.muted">{{ errorText(error) }}</p>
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

  protected readonly scope = signal<string>('global');
  protected readonly isGuest = this.auth.isGuest;
  protected readonly country = computed(() => this.auth.user()?.country ?? null);
  protected readonly tabs = computed((): Tab[] => [
    { id: 'me', label: 'Me' },
    { id: 'national', label: this.country() ? `National (${this.country()})` : 'National' },
    { id: 'global', label: 'Global' },
  ]);
  protected readonly empty = computed(() => EMPTY[this.scope() as Scope] ?? EMPTY.global);

  protected readonly board = resource({
    params: () => this.scope(),
    loader: ({ params }) => this.load(params),
  });
  protected readonly errorText = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  private load(scope: string): Promise<Board> {
    if (scope === 'global' || scope === 'national') return this.api.sprintLeaderboard(scope);
    if (!this.isGuest()) return this.api.mySprints();
    const username = this.auth.user()?.username ?? '';
    const entries = loadGuestSprints().map((sprint, index) => ({
      ...sprint,
      rank: index + 1,
      username,
      avatarUrl: null,
    }));
    return Promise.resolve({ entries, you: null });
  }
}
