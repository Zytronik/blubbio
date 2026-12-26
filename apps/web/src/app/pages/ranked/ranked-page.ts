import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  resource,
  signal,
  untracked,
} from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { PlayBlocked } from '../../ui/play-blocked/play-blocked';
import { ReconnectNotice } from '../../ui/reconnect-notice/reconnect-notice';
import { RankedStanding } from '../../features/ranked-standing/ranked-standing';
import { Screen } from '../../ui/screen/screen';
import { VersusView } from '../../features/versus-view/versus-view';
import { AuthStore } from '../../core/auth/auth.store';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { PlayDevice } from '../../core/game/play-device';
import { RankedApiService } from '../../core/ranked/ranked-api.service';
import { RankedStore } from '../../core/ranked/ranked.store';
import { MatchService } from '../../core/rooms/match.service';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { awayOpponent } from '../../core/rooms/away-opponent';
import { seriesScore } from '../../core/rooms/series-score';
import { RankedGames } from './features/ranked-games/ranked-games';
import { RankedLeaderboard } from './features/ranked-leaderboard/ranked-leaderboard';
import { RankedResult } from './features/ranked-result/ranked-result';
import { VsScreen } from './features/vs-screen/vs-screen';

@Component({
  selector: 'app-ranked-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Screen,
    FormButton,
    PlayBlocked,
    RankedStanding,
    RankedGames,
    RankedLeaderboard,
    RankedResult,
    ReconnectNotice,
    VersusView,
    VsScreen,
  ],
  template: `
    @if (matches.session(); as session) {
      <app-versus-view
        [session]="session"
        [end]="matches.end()"
        [usernames]="matches.usernames()"
        [score]="score()"
        [rounds]="matches.rounds()"
        (left)="forfeit()"
        (closed)="closeMatch()"
      />
      @if (away(); as gone) {
        <app-reconnect-notice [away]="gone" />
      }
    } @else if (vs(); as found) {
      <app-vs-screen [found]="found" />
    } @else if (inMatch()) {
      <span [class]="loading" role="status" aria-label="Joining the match"></span>
    } @else {
      <app-screen title="Ranked" mode="ranked" back="/multi">
        @if (auth.hasAccount()) {
          @if (ranked.result(); as result) {
            <app-ranked-result [result]="result" />
          } @else if (standing.hasValue()) {
            <app-ranked-standing [standing]="standing.value()" />
          } @else if (standing.isLoading()) {
            <span [class]="loading" role="status" aria-label="Loading your rank"></span>
          }

          <div [class]="styles.queue">
            @if (ranked.queued()) {
              <button type="button" appButton tone="secondary" (click)="ranked.leave()">
                Leave queue · {{ ranked.waited() }}
              </button>
              <span [class]="styles.muted">
                Play something else while you wait: the match finds you anywhere.
              </span>
            } @else if (device.blocker(); as blocker) {
              <app-play-blocked [blocker]="blocker" />
            } @else {
              <button type="button" appButton [pending]="ranked.joining()" (click)="queue()">
                {{ ranked.result() ? 'Play again' : 'Find a match' }}
              </button>
            }
            @if (ranked.status(); as status) {
              <span [class]="styles.muted">
                {{ status.queued }} in the queue · {{ status.playing }} playing
              </span>
            }
          </div>

          <section [class]="styles.section" aria-labelledby="ranked-games">
            <h2 id="ranked-games" [class]="styles.heading">Your matches</h2>
            @if (games.hasValue()) {
              <app-ranked-games [games]="games.value()" />
            } @else if (games.isLoading()) {
              <span [class]="loading" role="status" aria-label="Loading your matches"></span>
            }
          </section>
        } @else {
          <p [class]="styles.muted">Make an account to play ranked and get a rank.</p>
        }

        <section [class]="styles.section" aria-labelledby="ranked-board">
          <h2 id="ranked-board" [class]="styles.heading">Leaderboard</h2>
          <app-ranked-leaderboard [version]="version()" />
        </section>
      </app-screen>
    }
  `,
})
export class RankedPage {
  protected readonly auth = inject(AuthStore);
  protected readonly device = inject(PlayDevice);
  protected readonly ranked = inject(RankedStore);
  protected readonly matches = inject(MatchService);
  private readonly rooms = inject(RoomsStore);
  private readonly api = inject(RankedApiService);

  protected readonly version = signal(0);
  protected readonly standing = resource({
    params: () => (this.auth.hasAccount() ? { version: this.version() } : undefined),
    loader: () => this.api.standing(),
  });
  protected readonly games = resource({
    params: () => (this.auth.hasAccount() ? { version: this.version() } : undefined),
    loader: () => this.api.games(),
  });
  private readonly room = computed(() => {
    const room = this.rooms.room();
    return room?.ranked ? room : null;
  });
  protected readonly inMatch = computed(() => this.room()?.status === 'playing');
  protected readonly vs = computed(() =>
    this.ranked.result() === null ? this.ranked.found() : null,
  );
  protected readonly score = computed(() => seriesScore(this.room()));
  protected readonly away = awayOpponent(this.room);

  protected readonly loading = spinner();
  protected readonly styles = {
    queue: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    section: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    toastLoadErrors(this.standing, 'Your rank');
    toastLoadErrors(this.games, 'Your matches');
    this.ranked.shownOnPage.set(true);
    void this.ranked.watch();
    effect(() => {
      if (this.ranked.result() !== null) untracked(() => this.version.update((count) => count + 1));
    });
    inject(DestroyRef).onDestroy(() => {
      this.ranked.shownOnPage.set(false);
      this.ranked.unwatch();
      this.leaveFinishedMatch();
    });
  }

  protected queue(): Promise<void> {
    return this.ranked.join();
  }

  protected forfeit(): void {
    this.rooms.leave();
  }

  protected closeMatch(): void {
    this.matches.close();
    this.ranked.found.set(null);
    this.leaveFinishedMatch();
  }

  private leaveFinishedMatch(): void {
    if (this.room()?.status === 'waiting') this.rooms.leave();
  }
}
